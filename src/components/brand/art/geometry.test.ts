import { describe, expect, it } from "vitest";

import {
  atX,
  edge,
  glyphAngles,
  go,
  meet,
  round,
  segmentAngle,
  vEdgeAngles,
} from "./geometry";

// The drawing helpers every piece of art is built on (spec 0020.1, AC-K1).

const TOLERANCE = 0.6;

const near = (a: number, b: number) => {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d) <= TOLERANCE;
};

describe("glyphAngles", () => {
  it("lists horizontal, vertical and the V's six outline edges", () => {
    const angles = glyphAngles();
    expect(angles).toHaveLength(8);
    expect(angles[0]).toBe(0);
    expect(angles).toContain(90);
    expect(vEdgeAngles.map((a) => Math.round(a * 10) / 10)).toEqual([
      112.4, 142, 35.7, 63.3, 42.9, 140.5,
    ]);
  });

  it("names each edge the way the shapes use it", () => {
    expect(Math.round(edge.a)).toBe(36);
    expect(Math.round(edge.f)).toBe(142);
  });
});

describe("geometry helpers", () => {
  it("go walks along an angle, backward for a negative length", () => {
    expect(round(go([0, 0], 0, 5))).toEqual([5, 0]);
    expect(round(go([0, 0], 90, 5))).toEqual([0, -5]);
    expect(round(go([0, 0], 90, -5))).toEqual([0, 5]);
  });

  it("meet finds where two lines cross, and refuses parallel lines", () => {
    expect(round(meet([0, 0], 0, [3, 4], 90))).toEqual([3, 0]);
    expect(() => meet([0, 0], 0, [0, 4], 0)).toThrow();
  });

  it("atX keeps the point on the line", () => {
    const p = atX([0, 0], edge.c, 4);
    expect(near(segmentAngle([0, 0], p), edge.c)).toBe(true);
  });
});
