import { describe, expect, it } from "vitest";

import {
  betweenStops,
  kelvin,
  lightNameOf,
  lightOf,
  neutral,
  screenColor,
  steamAt,
  warmthTrack,
} from "./light";
import { lampStops } from "./pictures";

/** What each of the nine lamps gives at a place, in their order. */
const sharesAt = (deg: number) => {
  const [stop, share] = betweenStops(deg);
  return lampStops.map((_, i) =>
    i === stop ? 1 - share : i === stop + 1 ? share : 0,
  );
};

describe("the lamp between its places", () => {
  // covers: AC-V3 (spec 0023.7)
  it("always gives one whole lamp, from no more than two places", () => {
    for (let deg = -200; deg <= 200; deg += 0.5) {
      const shares = sharesAt(deg);
      expect(shares.reduce((sum, share) => sum + share, 0)).toBeCloseTo(1);
      expect(Math.min(...shares)).toBeGreaterThanOrEqual(0);
      expect(shares.filter((share) => share > 0).length).toBeLessThan(3);
    }
  });

  // covers: AC-V3
  it("shows each place alone when it stands on it", () => {
    lampStops.forEach((stop, at) => {
      expect(sharesAt(stop)).toEqual(lampStops.map((_, i) => +(i === at)));
    });
  });

  // covers: AC-V3
  it("goes evenly from one place to the next and waits at the ends", () => {
    expect(betweenStops(17.5)).toEqual([4, 0.5]);
    expect(betweenStops(-400)).toEqual([0, 0]);
    expect(betweenStops(400)).toEqual([lampStops.length - 2, 1]);
  });
});

describe("the warmth", () => {
  // covers: AC-V3
  it("is neutral in the middle, redder when low and bluer when high", () => {
    for (const part of lightOf(neutral)) expect(part).toBeCloseTo(1);
    let last = Infinity;
    for (let warmth = kelvin.min; warmth <= kelvin.max; warmth += 50) {
      const [red, green, blue] = lightOf(warmth);
      expect(red / blue).toBeLessThan(last);
      last = red / blue;
      // It changes the colour and never the brightness.
      expect(0.2126 * red + 0.7152 * green + 0.0722 * blue).toBeCloseTo(1);
    }
  });

  // covers: AC-V2, AC-V3
  it("has a name and a colour for the screen", () => {
    expect([2700, 3600, 4300, 5200, 6500].map(lightNameOf)).toEqual([
      "warm",
      "mid",
      "mid",
      "mid",
      "cool",
    ]);
    expect(screenColor(lightOf(kelvin.min))).toMatch(/^255 \d+ \d+$/);
    expect(screenColor(lightOf(kelvin.max))).toMatch(/^\d+ \d+ 255$/);
    expect(warmthTrack.match(/rgb\(\d+ \d+ \d+\)/g)).toHaveLength(9);
  });
});

describe("the steam", () => {
  // covers: AC-V4
  it("is brightest from behind and falls as the lamp comes forward", () => {
    expect(steamAt(0)).toBe(1);
    for (let deg = 0; deg < 104; deg++) {
      expect(steamAt(deg + 1)).toBeLessThan(steamAt(deg));
      expect(steamAt(-deg)).toBeCloseTo(steamAt(deg));
    }
    expect(steamAt(90)).toBeLessThan(0.1);
    for (const deg of [105, 145, -105, -145]) expect(steamAt(deg)).toBe(0);
  });
});
