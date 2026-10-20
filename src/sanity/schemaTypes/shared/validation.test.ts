import { describe, expect, it } from "vitest";

import {
  bothOrNeither,
  fileAssetRule,
  imageRefSize,
  internationalPhone,
  linkSchemes,
  maxLocaleLength,
  minWidthWarning,
  requireImage,
  requireLocales,
  squareImage,
  yearsMatchFounding,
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

// Spec 0006, AC-14.
describe("imageRefSize", () => {
  it("reads the size from an uploaded image id", () => {
    expect(imageRefSize("image-a1b2c3-512x512-png")).toEqual({
      width: 512,
      height: 512,
    });
  });

  it("returns null for anything else", () => {
    expect(imageRefSize("image-placeholder")).toBeNull();
    expect(imageRefSize(undefined)).toBeNull();
  });
});

describe("squareImage", () => {
  const logo = (ref: string) => ({ asset: { _type: "reference", _ref: ref } });
  const rule = squareImage(112);

  // covers: AC-14
  it("passes a square image at or above the minimum", () => {
    expect(rule(logo("image-abc-112x112-png"))).toBe(true);
    expect(rule(logo("image-abc-512x512-png"))).toBe(true);
  });

  // covers: AC-14
  it("blocks a missing, wide or small image", () => {
    expect(rule(undefined)).toBe("Image is required.");
    expect(rule(logo("image-abc-600x300-png"))).toContain("square");
    expect(rule(logo("image-abc-100x100-png"))).toContain("at least 112");
  });
});

describe("yearsMatchFounding", () => {
  // covers: AC-14
  it("passes when the numbers agree and warns when they do not", () => {
    expect(yearsMatchFounding(5, 2021, 2026)).toBe(true);
    expect(yearsMatchFounding(4, 2021, 2026)).toContain("5 years");
  });

  it("stays quiet while either number is empty", () => {
    expect(yearsMatchFounding(undefined, 2021, 2026)).toBe(true);
    expect(yearsMatchFounding(5, undefined, 2026)).toBe(true);
  });
});

// Spec 0007.

describe("minWidthWarning", () => {
  const rule = minWidthWarning(1600);
  const image = (ref: string) => ({ image: { asset: { _ref: ref } } });

  // covers: AC-5
  it("passes at or above the width and with no image", () => {
    expect(rule(image("image-abc-1600x900-jpg"))).toBe(true);
    expect(rule(image("image-abc-2400x1350-jpg"))).toBe(true);
    expect(rule(undefined)).toBe(true);
    expect(rule({ decorative: true })).toBe(true);
  });

  // covers: AC-5
  it("names the width when the image is narrower", () => {
    expect(rule(image("image-abc-1200x675-png"))).toMatch(
      /1200 pixels wide.*1600/,
    );
  });
});

describe("fileAssetRule", () => {
  const rule = fileAssetRule({
    mimeType: "video/mp4",
    maxBytes: 4 * 1024 * 1024,
  });
  const file = { asset: { _ref: "file-abc-mp4" } };
  const context = (result: unknown, fail = false) => ({
    getClient: () => ({
      fetch: () =>
        fail ? Promise.reject(new Error("offline")) : Promise.resolve(result),
    }),
  });

  // covers: AC-14
  it("passes a small file of the right type, and an empty field", async () => {
    await expect(
      rule(file, context({ size: 150_000, mimeType: "video/mp4" })),
    ).resolves.toBe(true);
    await expect(rule(undefined, context(null))).resolves.toBe(true);
  });

  // covers: AC-14
  it("blocks a file over the limit", async () => {
    await expect(
      rule(file, context({ size: 5 * 1024 * 1024, mimeType: "video/mp4" })),
    ).resolves.toMatch(/at most 4 MB \(this one is 5 MB\)/);
  });

  // covers: AC-14
  it("blocks the wrong type", async () => {
    await expect(
      rule(file, context({ size: 1000, mimeType: "video/quicktime" })),
    ).resolves.toMatch(/video\/mp4.*video\/quicktime/);
  });

  // covers: AC-14
  it("asks for a new upload when the asset can't be read", async () => {
    for (const ctx of [
      context(null),
      context({ mimeType: "video/mp4" }),
      context(null, true),
    ]) {
      await expect(rule(file, ctx)).resolves.toMatch(/Upload the file again/);
    }
  });
});
