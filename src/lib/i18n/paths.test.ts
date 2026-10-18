import { describe, expect, it } from "vitest";

import {
  editionFor,
  editionKeys,
  editions,
  isEdition,
  localeNames,
  otherLocale,
  otherMarket,
} from "./editions";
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

  // covers: AC-1 (dir follows the language)
  it("gives every edition the direction of its language", () => {
    for (const key of editionKeys) {
      const { locale, dir } = editions[key];
      expect(dir).toBe(locale === "ar" ? "rtl" : "ltr");
    }
  });

  // covers: AC-9
  it("codes each edition for hreflang and Open Graph", () => {
    expect(editionKeys.map((key) => editions[key].hreflang)).toEqual([
      "ar",
      "en",
      "ar-SA",
      "en-SA",
    ]);
    expect(editionKeys.map((key) => editions[key].ogLocale)).toEqual([
      "ar",
      "en",
      "ar_SA",
      "en_SA",
    ]);
  });

  // covers: AC-6, AC-7 (the switches flip one axis and keep the other)
  it("flips the language or the market and back", () => {
    expect(otherLocale("ar")).toBe("en");
    expect(otherLocale("en")).toBe("ar");
    expect(otherMarket("ye")).toBe("sa");
    expect(otherMarket("sa")).toBe("ye");
    for (const key of editionKeys) {
      const { locale, market } = editions[key];
      const language = editionFor(otherLocale(locale), market);
      const site = editionFor(locale, otherMarket(market));
      expect(editions[language].market).toBe(market);
      expect(editions[site].locale).toBe(locale);
      expect(editionFor(otherLocale(editions[language].locale), market)).toBe(
        key,
      );
    }
  });

  // covers: AC-6 (language link labeled in its own script)
  it("names each language in its own script", () => {
    expect(localeNames).toEqual({ ar: "العربية", en: "English" });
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
    for (const path of [
      "/ar/not-found",
      "/ar/not-found/bilingual",
      "/fr",
      "/sa/en",
    ]) {
      expect(classifyPath(path, true)).toEqual({ kind: "pass" });
    }
  });

  // covers: AC-5
  it.each([
    ["/sa/en", "/sa-en"],
    ["/sa/en/", "/sa-en"],
    ["/sa/en/x", "/sa-en/x"],
    ["/sa/en/x/", "/sa-en/x"],
    ["/sa/en//x", "/sa-en//x"],
    ["/sa/en/x%2Fy", "/sa-en/x%2Fy"],
    ["/sa/en/not-found", "/sa-en/not-found"],
  ])("redirects the typo %s to %s", (path, pathname) => {
    expect(classifyPath(path, false)).toEqual({ kind: "redirect", pathname });
  });

  it("redirects only the exact lowercase typo", () => {
    expect(classifyPath("/sa/En", false)).toEqual({ kind: "pass" });
    expect(classifyPath("/sa/enx", false)).toEqual({ kind: "pass" });
    expect(classifyPath("/sa/%65n", false)).toEqual({ kind: "pass" });
    expect(classifyPath("/SA/en", false)).toEqual({
      kind: "not-found",
      edition: null,
    });
  });
});
