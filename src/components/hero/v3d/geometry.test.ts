import { describe, expect, it } from "vitest";

import {
  edgeLine,
  facetCentroid,
  facetTriangles,
  parseColor,
  rimEdge,
  svgPoints,
  vFacets,
  vSize,
  vVertices,
  vViewBox,
  type Point,
} from "./geometry";

/** Twice the signed area of a triangle (positive when counterclockwise). */
const cross = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

describe("the V facets", () => {
  it("has between three and five facets, one with the amber rim", () => {
    expect(vFacets.length).toBeGreaterThanOrEqual(3);
    expect(vFacets.length).toBeLessThanOrEqual(5);
    expect(vFacets.filter((facet) => facet.rim)).toHaveLength(1);
  });

  it("every facet is a convex quad", () => {
    for (const facet of vFacets) {
      const [a, b, c, d] = facet.corners;
      const turns = [
        cross(a, b, c),
        cross(b, c, d),
        cross(c, d, a),
        cross(d, a, b),
      ];
      const sign = Math.sign(turns[0] ?? 0);
      expect(sign).not.toBe(0);
      for (const turn of turns) expect(Math.sign(turn)).toBe(sign);
    }
  });

  it("is left to right symmetric (a logo, never mirrored by direction)", () => {
    const mirrored = (name: string) => vFacets.find((f) => f.name === name);
    for (const [left, right] of [
      ["leftOuter", "rightOuter"],
      ["leftInner", "rightInner"],
    ] as const) {
      const a = mirrored(left)
        ?.corners.map(([x, y]) => `${-x},${y}`)
        .sort();
      const b = mirrored(right)
        ?.corners.map(([x, y]) => `${x},${y}`)
        .sort();
      expect(a).toEqual(b);
    }
    for (const facet of vFacets) {
      expect(Math.sign(facetCentroid(facet)[0])).toBe(facet.side);
    }
  });

  it("fits a centered 2 by 1.85 box, which the viewBox describes", () => {
    const points = vFacets.flatMap((facet) => facet.corners);
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    expect(Math.min(...xs)).toBe(-1);
    expect(Math.max(...xs)).toBe(1);
    expect(Math.max(...ys)).toBeCloseTo(vSize.height / 2, 10);
    expect(Math.min(...ys)).toBeCloseTo(-vSize.height / 2, 10);
    expect(vViewBox).toBe("-1 -0.925 2 1.85");
  });

  it("makes two triangles per facet, six vertices each", () => {
    for (const facet of vFacets) expect(facetTriangles(facet)).toHaveLength(12);
    expect(vVertices()).toHaveLength(vFacets.length * 12);
  });

  it("flips y for SVG points", () => {
    const facet = vFacets[0];
    expect(facet && svgPoints(facet)).toBe(
      "-1,-0.925 -0.52,-0.925 0,0.225 0,0.925",
    );
  });
});

describe("edgeLine", () => {
  it("gives the distance from a line", () => {
    const [nx, ny, c] = edgeLine([0, 0], [1, 0]);
    expect(Math.abs(nx * 3 + ny * 2 - c)).toBeCloseTo(2, 10);
  });

  it("the rim runs along the outer edge of the left wing", () => {
    const rim = vFacets.find((facet) => facet.rim);
    const edge = rim && rimEdge(rim);
    expect(edge).toEqual([
      [-1, 0.925],
      [0, -0.925],
    ]);
    const [nx, ny, c] = edgeLine(...edge!);
    for (const [x, y] of edge!) expect(nx * x + ny * y - c).toBeCloseTo(0, 10);
  });
});

describe("parseColor", () => {
  it("reads hex and computed rgb colors", () => {
    expect(parseColor("#1F5C5A")).toEqual([31 / 255, 92 / 255, 90 / 255]);
    expect(parseColor(" rgb(94, 198, 208) ")).toEqual([
      94 / 255,
      198 / 255,
      208 / 255,
    ]);
    expect(parseColor("rgba(242 165 65 / 1)")).toEqual([
      242 / 255,
      165 / 255,
      65 / 255,
    ]);
  });

  it("rejects anything else", () => {
    expect(parseColor("")).toBeNull();
    expect(parseColor("teal")).toBeNull();
    expect(parseColor("#fff")).toBeNull();
    expect(parseColor("rgb(300, 0, 0)")).toBeNull();
  });
});
