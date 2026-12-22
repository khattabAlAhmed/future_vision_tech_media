import { describe, expect, it } from "vitest";

import {
  ringArea,
  simplifyCountry,
  simplifyLine,
  simplifyRing,
  type Point,
} from "./simplify";

// Spec 0020.3, AC-M2: the outline simplifier.

const square: Point[] = [
  [0, 0],
  [1, 0.001],
  [2, 0],
  [2, 2],
  [0, 2],
  [0, 0],
];

const circle = (count: number, radius: number, cx = 0): Point[] => {
  const points = Array.from({ length: count }, (_, i): Point => {
    const t = (i / count) * 2 * Math.PI;
    return [cx + radius * Math.cos(t), radius * Math.sin(t)];
  });
  return [...points, points[0]!];
};

describe("the outline simplifier", () => {
  // covers: AC-M2
  it("drops points within the tolerance and keeps the ones beyond it", () => {
    const line: Point[] = [
      [0, 0],
      [1, 0.05],
      [2, 0],
      [3, 1],
      [4, 0],
    ];
    expect(simplifyLine(line, 0.1)).toEqual([
      [0, 0],
      [2, 0],
      [3, 1],
      [4, 0],
    ]);
    expect(simplifyLine(line, 0)).toEqual(line);
  });

  // covers: AC-M2
  it("keeps a ring's corners and returns it without the repeated point", () => {
    expect(simplifyRing(square, 0.01)).toEqual([
      [0, 0],
      [2, 0],
      [2, 2],
      [0, 2],
    ]);
  });

  // covers: AC-M2
  it("fits every kept ring in the point limit, largest first", () => {
    const speck = circle(12, 0.01, 9);
    const { rings, tolerance } = simplifyCountry(
      [circle(300, 0.5, 5), circle(900, 3), speck],
      100,
    );
    expect(rings).toHaveLength(2);
    expect(rings.flat().length).toBeLessThanOrEqual(100);
    expect(tolerance).toBeGreaterThan(0);
    expect(ringArea(rings[0]!)).toBeGreaterThan(ringArea(rings[1]!));
    for (const value of rings.flat(2)) {
      expect(value).toBe(Math.round(value * 1000) / 1000);
    }
  });
});
