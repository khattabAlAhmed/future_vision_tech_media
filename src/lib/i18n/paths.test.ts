import { describe, expect, it } from "vitest";

import { editionFor, editionKeys, editions, isEdition } from "./editions";
import { buildAlternates, editionPath, marketsFor, swapEdition } from "./paths";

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
