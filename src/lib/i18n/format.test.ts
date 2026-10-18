import { describe, expect, it } from "vitest";

import { formatNumber, isolateLtr } from "./format";

describe("formatNumber", () => {
  // covers: AC-6 (spec 0004)
  it("uses Latin digits in Arabic and English", () => {
    expect(formatNumber("ar", 1234567)).toBe("1,234,567");
    expect(formatNumber("en", 1234567)).toBe("1,234,567");
    expect(formatNumber("ar", 9)).toBe("9");
  });

  it("never uses Arabic Indic digits, even for zero and decimals", () => {
    for (const value of [0, 1200, 3.5]) {
      expect(formatNumber("ar", value)).not.toMatch(/[٠-٩۰-۹]/);
    }
    expect(formatNumber("ar", 1200)).toBe("1,200");
    expect(formatNumber("ar", 0)).toBe("0");
  });
});

describe("isolateLtr", () => {
  it("wraps text in a left to right isolate", () => {
    expect(isolateLtr("+40%")).toBe("⁦+40%⁩");
  });
});
