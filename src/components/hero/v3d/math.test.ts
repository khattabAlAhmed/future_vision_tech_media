import { describe, expect, it } from "vitest";

import { motionTokens } from "@/lib/motion/tokens";

import {
  clamp,
  compose,
  cubicBezier,
  damp,
  easingFrom,
  identity,
  multiply,
  perspective,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  smoothstep,
  transformDirection,
  transformPoint,
  translation,
  type Vec3,
} from "./math";

const close = (actual: Vec3, expected: Vec3) => {
  actual.forEach((value, index) =>
    expect(value).toBeCloseTo(expected[index] ?? NaN, 5),
  );
};

describe("easing", () => {
  it("a linear bezier returns its input", () => {
    const linear = cubicBezier(0, 0, 1, 1);
    for (const t of [0, 0.1, 0.25, 0.5, 0.8, 1]) {
      expect(linear(t)).toBeCloseTo(t, 4);
    }
  });

  it("the ease out token starts at 0, ends at 1 and runs ahead early", () => {
    const ease = easingFrom(motionTokens.ease.out);
    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
    expect(ease(-1)).toBe(0);
    expect(ease(2)).toBe(1);
    expect(ease(0.25)).toBeGreaterThan(0.6);
  });

  it("never goes backward", () => {
    const ease = easingFrom(motionTokens.ease.inOut);
    let previous = 0;
    for (let i = 1; i <= 100; i += 1) {
      const value = ease(i / 100);
      expect(value).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = value;
    }
  });

  it("matches the CSS curve at its midpoint (ease-in-out is symmetric)", () => {
    expect(easingFrom(motionTokens.ease.inOut)(0.5)).toBeCloseTo(0.5, 4);
  });

  it("rejects anything that is not a cubic-bezier", () => {
    expect(() => easingFrom("ease-out")).toThrow(/cubic-bezier/);
  });
});

describe("scalars", () => {
  it("clamps, smoothsteps and damps", () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-5, 0, 1)).toBe(0);
    expect(smoothstep(0, 1, 0.5)).toBe(0.5);
    expect(smoothstep(0.2, 0.4, 0.1)).toBe(0);
    expect(smoothstep(0.2, 0.4, 0.9)).toBe(1);
    expect(damp(0, 1, 5, 0)).toBe(0);
    expect(damp(0, 1, 5, 10)).toBeCloseTo(1, 6);
  });

  it("damps the same over one long step as over many short ones", () => {
    let stepped = 0;
    for (let i = 0; i < 10; i += 1) stepped = damp(stepped, 1, 4, 0.01);
    expect(stepped).toBeCloseTo(damp(0, 1, 4, 0.1), 10);
  });
});

describe("matrices", () => {
  it("identity changes nothing", () => {
    close(transformPoint(identity(), [1, 2, 3]), [1, 2, 3]);
    expect(Array.from(multiply(identity(), translation(1, 2, 3)))).toEqual(
      Array.from(translation(1, 2, 3)),
    );
  });

  it("applies the last matrix of a composition first", () => {
    const m = compose(translation(1, 0, 0), scaling(2));
    close(transformPoint(m, [1, 1, 1]), [3, 2, 2]);
  });

  it("rotates by the right hand rule", () => {
    const quarter = Math.PI / 2;
    close(transformPoint(rotationZ(quarter), [1, 0, 0]), [0, 1, 0]);
    close(transformPoint(rotationX(quarter), [0, 1, 0]), [0, 0, 1]);
    close(transformPoint(rotationY(quarter), [0, 0, 1]), [1, 0, 0]);
  });

  it("normalizes directions and ignores translation", () => {
    close(
      transformDirection(compose(translation(9, 9, 9), scaling(3)), [0, 0, 1]),
      [0, 0, 1],
    );
  });

  it("projects the near and far planes to -1 and 1", () => {
    const p = perspective(Math.PI / 3, 1, 0.5, 10);
    expect(transformPoint(p, [0, 0, -0.5])[2]).toBeCloseTo(-1, 5);
    expect(transformPoint(p, [0, 0, -10])[2]).toBeCloseTo(1, 5);
  });
});
