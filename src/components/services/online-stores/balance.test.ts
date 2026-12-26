import { describe, expect, it } from "vitest";

import {
  balanceReducer,
  geometry,
  noChoices,
  panShift,
  sides,
  slotOf,
  stop,
  tiltOf,
  verdictOf,
  type Choices,
  type Side,
} from "./balance";
import { springStep } from "./swing";

const choose = (choices: Choices, side: Side, reason: number, on = true) =>
  balanceReducer(choices, { type: "choose", side, reason, on });
const withCounts = (a: number, b: number): Choices => ({
  a: [0, 1, 2, 3].slice(0, a),
  b: [0, 1, 2, 3].slice(0, b),
});

describe("the balance", () => {
  // covers: AC-S8 (spec 0023.2)
  it("says the side with more reasons, and is level when they are equal", () => {
    expect(verdictOf(noChoices)).toBe("none");
    for (let a = 0; a <= 4; a += 1)
      for (let b = 0; b <= 4; b += 1) {
        const choices = withCounts(a, b);
        const tilt = tiltOf(choices);
        // As ready to recommend one as the other.
        expect(tilt + tiltOf(withCounts(b, a))).toBe(0);
        expect(Math.abs(tilt)).toBeLessThan(stop);
        if (a === b) {
          expect(Math.abs(tilt)).toBe(0);
          expect(verdictOf(choices)).toBe(a === 0 ? "none" : "even");
        } else {
          expect(verdictOf(choices)).toBe(a > b ? "a" : "b");
          expect(Math.sign(tilt)).toBe(Math.sign(a - b));
        }
      }
  });

  // covers: AC-S8
  it("keeps each reason once, in the order chosen, and can be emptied", () => {
    const two = choose(choose(noChoices, "a", 2), "a", 0);
    expect(two).toEqual({ a: [2, 0], b: [] });
    expect(choose(two, "a", 2)).toEqual({ a: [0, 2], b: [] });
    expect(choose(two, "a", 2, false)).toEqual({ a: [0], b: [] });
    expect(balanceReducer(two, { type: "empty" })).toEqual(noChoices);
    expect(sides).toHaveLength(2);
  });

  it("has room for four weights on a pan", () => {
    for (let count = 1; count <= 3; count += 1) {
      const places = Array.from({ length: count }, (_, i) => slotOf(i, count));
      expect(new Set(places).size).toBe(count);
      expect(places.toSorted((x, y) => x - y)).toEqual(places);
    }
    expect(slotOf(3, 4)).toBe(0.5);
  });

  it("keeps its pans inside the picture at both ends of the swing", () => {
    const [left, right] = geometry.arms;
    for (const turn of [-stop, stop])
      for (const [i, arm] of [left, right].entries()) {
        const pan = geometry.pans[i];
        const high = geometry.height / geometry.width;
        const top = (parseFloat(String(pan?.top)) / 100) * high;
        const tall = (parseFloat(String(pan?.height)) / 100) * high;
        const [, down] = panShift(arm, turn);
        expect(top + down).toBeGreaterThan(-0.05);
        expect(top + tall + down).toBeLessThan(high + 0.05);
      }
    expect(panShift(left, 0)).toEqual([0, 0]);
  });

  it("comes to rest where it is drawn to, and never passes its stop", () => {
    let [angle, speed] = [0, 90];
    for (let i = 0; i < 1500; i += 1) {
      [angle, speed] = springStep(angle, speed, 7, 0.008);
      expect(Math.abs(angle)).toBeLessThanOrEqual(stop);
    }
    expect(angle).toBeCloseTo(7, 2);
    expect(speed).toBeCloseTo(0, 2);
  });
});
