import { describe, expect, it } from "vitest";

import {
  between,
  contrast,
  cream,
  cssOf,
  dark,
  distance,
  nameOn,
  rgbOf,
  shownContrast,
} from "./color";
import { glassColors, glassNames } from "./glass";

describe("one colour", () => {
  it("is read from its number, and written back as CSS", () => {
    expect(rgbOf(0xff0033)).toEqual([1, 0, 0.2]);
    expect(cssOf(0xf4e7cf)).toBe("#f4e7cf");
    // The zeros in front count too.
    expect(cssOf(0x0000ff)).toBe("#0000ff");
    expect(cssOf(dark)).toBe("#0e1f21");
  });
});

describe("the contrast of two colours", () => {
  // covers: AC-B4 (spec 0023.6)
  it("is the one of WCAG, whichever comes first", () => {
    expect(contrast(0x000000, 0xffffff)).toBeCloseTo(21, 5);
    expect(contrast(0xffffff, 0xffffff)).toBe(1);
    // The grey that is known to be the first to pass, and the one under it.
    expect(contrast(0x767676, 0xffffff)).toBeCloseTo(4.54, 2);
    expect(contrast(0x777777, 0xffffff)).toBeCloseTo(4.48, 2);
    expect(contrast(0x1f5c5a, 0xf5f3ef)).toBe(contrast(0xf5f3ef, 0x1f5c5a));
  });

  // covers: AC-B4
  it("is cut and never rounded up to the limit", () => {
    expect(shownContrast(4.499)).toBe(4.4);
    expect(shownContrast(4.5)).toBe(4.5);
    expect(shownContrast(21)).toBe(21);
  });

  // covers: AC-B4
  it("picks the ink that reads better on every glass", () => {
    for (const name of glassNames) {
      const ground = glassColors[name];
      const other = nameOn(ground) === cream ? dark : cream;
      expect(contrast(nameOn(ground), ground)).toBeGreaterThanOrEqual(
        contrast(other, ground),
      );
    }
  });
});

describe("two colours", () => {
  it("are as far apart as they look", () => {
    expect(distance(0xb3223a, 0xb3223a)).toBe(0);
    expect(distance(0x000000, 0xffffff)).toBeCloseTo(1, 2);
    expect(distance(0x6c3a86, 0x23478f)).toBeLessThan(
      distance(0x6c3a86, 0xf2a541),
    );
  });

  it("mix by a share", () => {
    expect(between(0x000000, 0xffffff, 0)).toBe(0x000000);
    expect(between(0x000000, 0xffffff, 1)).toBe(0xffffff);
    expect(between(0x000000, 0xff0000, 0.2)).toBe(0x330000);
  });
});
