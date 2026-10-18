import { describe, expect, it } from "vitest";

import { editionFor, editionKeys, editions, isEdition } from "./editions";
import {
  buildAlternates,
  classifyPath,
  editionPath,
  marketsFor,
  notFoundPath,
  swapEdition,
} from "./paths";

describe("editions", () => {
  // covers: AC-1
  it("has exactly the four editions with their language, market and direction", () => {
    expect(editionKeys).toEqual(["ar", "en", "sa", "sa-en"]);
    expect(editions.sa).toMatchObject({
      locale: "ar",
      market: "sa",
      dir: "rtl",
    });
    expect(editions["sa-en"]).toMatchObject({
      locale: "en",
      market: "sa",
      dir: "ltr",
    });
  });

  it("narrows only exact edition keys", () => {
    expect(isEdition("sa-en")).toBe(true);
    for (const value of ["AR", "ye", "fr", "", "//evil.com", "toString", 1]) {
      expect(isEdition(value)).toBe(false);
    }
  });

  it("maps each language and market pair back to its edition", () => {
    expect(editionFor("ar", "ye")).toBe("ar");
    expect(editionFor("en", "ye")).toBe("en");
    expect(editionFor("ar", "sa")).toBe("sa");
    expect(editionFor("en", "sa")).toBe("sa-en");
  });
});

describe("swapEdition", () => {
  // covers: AC-6, AC-7
  it("replaces only the first segment", () => {
    expect(swapEdition("/ar/services/web", "en")).toBe("/en/services/web");
    expect(swapEdition("/sa-en", "sa")).toBe("/sa");
    expect(swapEdition("/sa-en/", "en")).toBe("/en");
    expect(swapEdition("/en/work/a/b", "sa-en")).toBe("/sa-en/work/a/b");
  });

  it("falls back to the target home when there is no edition", () => {
    expect(swapEdition("/", "en")).toBe("/en");
    expect(swapEdition("/fr/x", "sa")).toBe("/sa");
    expect(swapEdition("", "ar")).toBe("/ar");
  });

  it("builds edition paths", () => {
    expect(editionPath("sa-en")).toBe("/sa-en");
    expect(editionPath("ar", "/services/x")).toBe("/ar/services/x");
  });
});

describe("marketsFor", () => {
  // covers: AC-10
  it.each([
    ["all", "service", ["ye", "sa"]],
    ["ye", "service", ["ye"]],
    ["sa", "service", ["sa"]],
    ["all", "work", ["ye", "sa"]],
    ["ye", "work", ["ye", "sa"]],
    ["sa", "work", ["ye", "sa"]],
  ] as const)("%s %s → %j", (market, type, expected) => {
    expect(marketsFor(market, type)).toEqual(expected);
  });
});

describe("buildAlternates", () => {
  // covers: AC-9
  it("gives the home page all four editions and x-default at /", () => {
    expect(buildAlternates("sa", "")).toEqual({
      canonical: "/sa",
      languages: {
        ar: "/ar",
        en: "/en",
        "ar-SA": "/sa",
        "en-SA": "/sa-en",
        "x-default": "/",
      },
    });
  });

  it("points x-default at the Arabic default version of other pages", () => {
    expect(buildAlternates("en", "/services/x").languages).toMatchObject({
      "x-default": "/ar/services/x",
    });
  });

  it("lists only the Saudi editions for a Saudi only page", () => {
    expect(buildAlternates("sa-en", "/services/x", ["sa"])).toEqual({
      canonical: "/sa-en/services/x",
      languages: {
        "ar-SA": "/sa/services/x",
        "en-SA": "/sa-en/services/x",
        "x-default": "/sa/services/x",
      },
    });
  });

  it("lists only the default editions for a Yemen only page", () => {
    expect(
      Object.keys(buildAlternates("ar", "/x", ["ye"]).languages ?? {}),
    ).toEqual(["ar", "en", "x-default"]);
  });
});

describe("notFoundPath", () => {
  // covers: AC-2, AC-12
  it("points at the reserved page, bilingual when no edition is known", () => {
    expect(notFoundPath("sa-en")).toBe("/sa-en/not-found");
    expect(notFoundPath(null)).toBe("/ar/not-found/bilingual");
  });
});

describe("classifyPath", () => {
  // covers: AC-2, AC-14
  it("sends the bare domain home", () => {
    expect(classifyPath("/", false)).toEqual({ kind: "home" });
  });

  it("rejects any first segment that is not exactly an edition", () => {
    for (const path of [
      "/fr",
      "/AR",
      "/Sa",
      "/ye",
      "/fr/about",
      "/%61r",
      "//x",
    ]) {
      expect(classifyPath(path, false)).toEqual({
        kind: "not-found",
        edition: null,
      });
    }
  });

  it("answers the reserved pages with a 404 when requested directly", () => {
    for (const path of ["/ar/not-found", "/ar/not-found/"]) {
      expect(classifyPath(path, false)).toEqual({
        kind: "not-found",
        edition: "ar",
      });
    }
    expect(classifyPath("/en/not-found/bilingual", false)).toEqual({
      kind: "not-found",
      edition: null,
    });
  });

  it("passes edition pages and every internal request", () => {
    for (const path of ["/ar", "/sa-en/services/web", "/ar/not-found/other"]) {
      expect(classifyPath(path, false)).toEqual({ kind: "pass" });
    }
    for (const path of ["/ar/not-found", "/ar/not-found/bilingual", "/fr"]) {
      expect(classifyPath(path, true)).toEqual({ kind: "pass" });
    }
  });
});
