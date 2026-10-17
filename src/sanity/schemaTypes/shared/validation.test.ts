import { describe, expect, it } from "vitest";

import {
  bothOrNeither,
  internationalPhone,
  linkSchemes,
  maxLocaleLength,
  requireImage,
  requireLocales,
} from "./validation";

// Spec 0002. These rules only guard publishing; a draft saves either way.

describe("requireLocales", () => {
  it("passes when both languages are filled", () => {
    expect(requireLocales({ ar: "نص", en: "Text" })).toBe(true);
  });

  // covers: AC-2
  it("names English when only English is empty", () => {
    expect(requireLocales({ ar: "نص", en: "" })).toBe("English is required.");
  });

  it("names Arabic when only Arabic is missing", () => {
    expect(requireLocales({ en: "Text" })).toBe("Arabic is required.");
  });

  it("names both languages when the value is empty", () => {
    expect(requireLocales(undefined)).toBe("Arabic and English is required.");
    expect(requireLocales({})).toBe("Arabic and English is required.");
  });

  it("treats whitespace only text as empty, so query fallbacks never pick a blank", () => {
    expect(requireLocales({ ar: "   ", en: "Text" })).toBe(
      "Arabic is required.",
    );
  });

  it("accepts rich text arrays and rejects empty ones", () => {
    const block = [{ _type: "block" }];
    expect(requireLocales({ ar: block, en: block })).toBe(true);
    expect(requireLocales({ ar: block, en: [] })).toBe("English is required.");
  });

  it("does not crash on a value that is not a language pair", () => {
    expect(requireLocales("just a string")).toBe(
      "Arabic and English is required.",
    );
    expect(requireLocales(null)).toBe("Arabic and English is required.");
  });
});

describe("bothOrNeither", () => {
  it("passes when both languages are filled", () => {
    expect(bothOrNeither({ ar: "نص", en: "Text" })).toBe(true);
  });

  it("passes when both languages are empty", () => {
    expect(bothOrNeither(undefined)).toBe(true);
    expect(bothOrNeither({ ar: "", en: " " })).toBe(true);
  });

  // covers: AC-2 (only the Arabic SEO title filled)
  it("refuses one language alone and asks for both or neither", () => {
    expect(bothOrNeither({ ar: "عنوان" })).toBe(
      "English is required. Fill both languages or leave both empty.",
    );
  });
});

describe("maxLocaleLength", () => {
  const max10 = maxLocaleLength(10);

  it("passes at exactly the limit", () => {
    expect(max10({ ar: "a".repeat(10), en: "b".repeat(10) })).toBe(true);
  });

  it("names the language that runs over", () => {
    expect(max10({ ar: "short", en: "b".repeat(11) })).toBe(
      "English is longer than 10 characters.",
    );
  });

  it("names both languages when both run over", () => {
    expect(max10({ ar: "a".repeat(11), en: "b".repeat(11) })).toBe(
      "Arabic and English is longer than 10 characters.",
    );
  });

  it("leaves missing or non text values to the other rules", () => {
    expect(max10(undefined)).toBe(true);
    expect(max10({ ar: [{ _type: "block" }] })).toBe(true);
  });
});

describe("internationalPhone", () => {
  // covers: AC-11
  it("accepts a number in international form", () => {
    expect(internationalPhone("+967771234567")).toBe(true);
    expect(internationalPhone("+966500000000")).toBe(true);
  });

  // covers: AC-11
  it.each([
    "0771234567",
    "+967 77 123",
    "967771234567",
    "+0771234567",
    "+1234567",
  ])("refuses %s", (phone) => {
    expect(internationalPhone(phone)).toMatch(/international form/);
  });

  it("refuses a number longer than E.164 allows", () => {
    expect(internationalPhone("+1234567890123456")).toMatch(
      /international form/,
    );
  });

  it("leaves an empty value to the required rule", () => {
    expect(internationalPhone(undefined)).toBe(true);
    expect(internationalPhone(null)).toBe(true);
    expect(internationalPhone("")).toBe(true);
  });

  it("refuses a value that is not a string", () => {
    expect(internationalPhone(967771234567)).toMatch(/international form/);
  });
});

describe("requireImage", () => {
  // covers: AC-16
  it("passes when the image has an uploaded asset", () => {
    expect(requireImage({ image: { asset: { _ref: "image-abc" } } })).toBe(
      true,
    );
  });

  it.each([
    ["no value", undefined],
    ["no image", { alt: { ar: "x", en: "x" } }],
    ["an image with no asset", { image: {} }],
  ])("refuses %s", (_label, value) => {
    expect(requireImage(value)).toBe("Image is required.");
  });
});

describe("linkSchemes", () => {
  // covers: AC-11 (https, mailto and tel are allowed; relative links and `#` are not)
  it("allows only full web, mail and phone links", () => {
    expect([...linkSchemes].sort()).toEqual(["http", "https", "mailto", "tel"]);
  });
});
