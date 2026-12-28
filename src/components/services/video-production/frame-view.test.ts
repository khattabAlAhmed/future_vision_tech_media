import { describe, expect, it } from "vitest";

import { closeView, coverView, wholeView, wide } from "./frame-view";
import { lensNames, lenses } from "./pictures";

const shapeOf = ([, , width, height]: readonly number[]) =>
  ((width ?? 0) / (height ?? 1)) * wide;

describe("the part of the picture a frame shows", () => {
  // covers: AC-V3 (spec 0023.7)
  it("has the frame's own shape and stands in the middle", () => {
    expect(coverView(wide)).toEqual([...wholeView]);
    for (const shape of [2.39, 4 / 3, 1]) {
      const view = coverView(shape);
      const [left, top, width, height] = view;
      expect(shapeOf(view)).toBeCloseTo(shape);
      expect(left * 2 + width).toBeCloseTo(1);
      expect(top * 2 + height).toBeCloseTo(1);
    }
  });

  // covers: AC-V1, AC-V3
  it("is cut from the still's own part, so nothing jumps", () => {
    const [, top, , height] = coverView(wide, coverView(2.39));
    expect(shapeOf(coverView(wide, coverView(2.39)))).toBeCloseTo(wide);
    expect([top, height]).toEqual([coverView(2.39)[1], coverView(2.39)[3]]);
  });

  // covers: AC-V2
  it("stays inside the picture when it is close to the glass", () => {
    for (const lens of lensNames) {
      const [left, top, width, height] = closeView(
        lenses[lens].glass,
        0.4,
        184 / 104,
      );
      expect(Math.min(left, top)).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(1);
      expect(top + height).toBeLessThanOrEqual(1);
    }
  });
});
