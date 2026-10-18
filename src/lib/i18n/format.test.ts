import { describe, expect, it } from "vitest";

import { formatNumber, isolateLtr } from "./format";

describe("formatNumber", () => {
  // covers: AC-6 (spec 0004)
  it("uses Latin digits in Arabic and English", () => {
    expect(formatNumber("ar", 1234567)).toBe("1,234,567");
    expect(formatNumber("en", 1234567)).toBe("1,234,567");
    expect(formatNumber("ar", 9)).toBe("9");
  });
});

describe("isolateLtr", () => {
  it("wraps text in a left to right isolate", () => {
    expect(isolateLtr("+40%")).toBe("⁦+40%⁩");
  });
});
