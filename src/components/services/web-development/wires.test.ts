import { describe, expect, it } from "vitest";

import { wireBetween, type Sides } from "./wires";

const area = { left: 100, top: 50 };
const phrase: Sides = { left: 300, right: 420, top: 200, bottom: 230 };
const fact: Sides = { left: 900, right: 1200, top: 100, bottom: 160 };
const numbers = (path: string) =>
  [...path.matchAll(/-?[\d.]+/g)].map(([value]) => Number(value));

describe("wireBetween", () => {
  // covers: AC-W9 (spec 0023.1)
  it("leaves the end of the phrase and meets the near edge of the fact", () => {
    const { path, end } = wireBetween(phrase, fact, area, "ltr");
    expect(path).toBe("M320 181 C536 181 584 80 800 80");
    expect(end).toEqual({ x: 800, y: 80 });
  });

  it("is mirrored in Arabic", () => {
    const width = 1300;
    const flip = ({ left, right, ...rest }: Sides): Sides => ({
      ...rest,
      left: width - right,
      right: width - left,
    });
    const whole = { left: 0, top: 0 };
    const ltr = numbers(wireBetween(phrase, fact, whole, "ltr").path);
    const rtl = numbers(
      wireBetween(flip(phrase), flip(fact), whole, "rtl").path,
    );
    ltr.forEach((value, i) =>
      expect(rtl[i]).toBeCloseTo(i % 2 ? value : width - value),
    );
  });

  it("still bends when the two are close", () => {
    const near: Sides = { ...fact, left: 430, right: 700 };
    const [x1 = 0, , c1 = 0, , c2 = 0, , x2 = 0] = numbers(
      wireBetween(phrase, near, area, "ltr").path,
    );
    expect(c1 - x1).toBe(70);
    expect(x2 - c2).toBe(70);
  });
});
