import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { locales } from "@/lib/i18n/editions";

import { hours, rowHeights } from "./shoot-day";
import { videoWords } from "./words";

const read = (path: string) =>
  readFileSync(new URL(path, import.meta.url), "utf8");
const styles = read("./sections.css");
const globals = read("../../../app/(site)/globals.css");

/** The colours the styles give one hour. */
const colorsOf = (at: number) => {
  const [, sky = "", sun = ""] =
    new RegExp(
      `\\[data-hour="${at}"\\] \\{\\s*--vp-sky: (#\\w{6});\\s*--vp-sun: (#\\w{6});`,
    ).exec(styles) ?? [];
  return { sky, sun };
};
const token = (name: string) =>
  new RegExp(`--color-${name}: (#\\w{6});`).exec(globals)?.[1] ?? "";

const brightness = (hex: string) => {
  const [red = NaN, green = NaN, blue = NaN] = [1, 3, 5].map((from) => {
    const part = parseInt(hex.slice(from, from + 2), 16) / 255;
    return part <= 0.04045 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
};
const contrast = (one: string, other: string) => {
  const [low = NaN, high = NaN] = [brightness(one), brightness(other)].toSorted(
    (a, b) => a - b,
  );
  return (high + 0.05) / (low + 0.05);
};

describe("the shoot day", () => {
  // covers: AC-V10 (spec 0023.7)
  it("has a sky for every row, in the order of the day", () => {
    for (const locale of locales)
      expect(videoWords[locale].day.rows).toHaveLength(hours.length);
    const times = hours.map(({ at }) => at);
    expect(times).toEqual(times.toSorted((a, b) => a - b));
  });

  // covers: AC-V10
  it("says the hour its sky was made for, in both languages", () => {
    for (const locale of locales)
      videoWords[locale].day.rows.forEach(([time], i) => {
        const [, hour = "", minute = ""] = /(\d+):(\d+)/.exec(time) ?? [];
        const at = Number(hour) + Number(minute) / 60;
        // The words use a clock of 12 hours, the skies one of 24.
        expect((hours[i]?.at ?? -1) % 12).toBeCloseTo(at % 12);
      });
  });

  // covers: AC-V10
  it("has a sky and a sun in the styles for every hour, and text that reads on it", () => {
    for (const { at, isNight } of hours) {
      const { sky, sun } = colorsOf(at);
      expect(sun, `the sun at ${at}`).toMatch(/^#/);
      const text = token(isNight ? "paper-50" : "ink-950");
      expect(contrast(text, sky), `the text at ${at}`).toBeGreaterThanOrEqual(
        4.5,
      );
    }
  });

  // covers: AC-V10
  it("gives a longer wait a taller row, within reason", () => {
    for (const height of rowHeights) {
      expect(height).toBeGreaterThanOrEqual(84);
      expect(height).toBeLessThanOrEqual(150);
    }
    // From two in the afternoon to five is the longest wait.
    expect(Math.max(...rowHeights)).toBe(rowHeights[5]);
  });
});
