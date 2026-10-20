import { describe, expect, it } from "vitest";

import { durationPattern, formatTime, parseDuration } from "./time";

// Spec 0007, AC-6 and AC-8.

describe("durationPattern", () => {
  // covers: AC-6
  it("accepts m:ss and h:mm:ss", () => {
    for (const text of ["0:05", "2:45", "12:00", "1:02:45", "10:00:00"]) {
      expect(durationPattern.test(text)).toBe(true);
    }
  });

  // covers: AC-6
  it("rejects malformed durations", () => {
    for (const text of [
      "1:5:45",
      "2:60",
      "245",
      "1:2",
      ":45",
      "1:02:45:00",
      "a:bc",
    ]) {
      expect(durationPattern.test(text)).toBe(false);
    }
  });
});

describe("parseDuration", () => {
  it("reads seconds", () => {
    expect(parseDuration("2:45")).toBe(165);
    expect(parseDuration("1:02:45")).toBe(3765);
    expect(parseDuration("1:5:45")).toBeNull();
    expect(parseDuration(undefined)).toBeNull();
  });
});

describe("formatTime", () => {
  // covers: AC-8
  it("formats under and over an hour", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(65.9)).toBe("1:05");
    expect(formatTime(3765)).toBe("1:02:45");
  });

  it("reads bad input as zero", () => {
    expect(formatTime(Number.NaN)).toBe("0:00");
    expect(formatTime(-4)).toBe("0:00");
  });
});
