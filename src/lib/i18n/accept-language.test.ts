import { describe, expect, it } from "vitest";

import { matchLocale } from "./accept-language";
import { locales } from "./editions";

describe("matchLocale", () => {
  // covers: AC-4
  it.each([
    ["en-US,en;q=0.9", "en"],
    ["fr,ar;q=0.5", "ar"],
    ["fr", null],
    ["en;q=0,ar", "ar"],
    ["ar-SA;q=0.8,en;q=0.8", "ar"],
    ["en;q=0.8,ar-SA;q=0.8", "ar"],
    ["en-GB", "en"],
    ["AR-sa", "ar"],
    ["*", null],
    ["en;q=abc,ar;q=0.1", "ar"],
    ["en;q=2", null],
    ["  en ; q=0.5 , ar ; q=0.4", "en"],
    ["", null],
  ])("%j → %s", (header, expected) => {
    expect(matchLocale(header, locales)).toBe(expected);
  });

  it("returns null without a header", () => {
    expect(matchLocale(null, locales)).toBeNull();
  });
});
