import { describe, expect, it } from "vitest";

import {
  aboveVPoints,
  edgeLine,
  facetCentroid,
  facetTriangles,
  parseColor,
  rimEdge,
  svgPoints,
  vCorners,
  vEye,
  vFacets,
  verticesPerFacet,
  vSize,
  vVertices,
  vViewBox,
  type Point,
} from "./geometry";

/** Twice the signed area of a triangle (positive when counterclockwise). */
const cross = (a: Point, b: Point, c: Point) =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

describe("the logo facets", () => {
  it("has four facets, two per wing, and no amber rim (the logo has none)", () => {
    expect(vFacets).toHaveLength(4);
    expect(vFacets.filter((facet) => facet.side === -1)).toHaveLength(2);
    expect(vFacets.filter((facet) => facet.side === 1)).toHaveLength(2);
    expect(vFacets.filter((facet) => facet.rim)).toHaveLength(0);
  });

  it("every facet is a real triangle", () => {
    for (const facet of vFacets) {
      const [a, b, c] = facet.corners;
      expect(Math.abs(cross(a, b, c))).toBeGreaterThan(0.05);
    }
  });

  it("alternates turquoise and teal faces, as the logo does", () => {
    expect(vFacets.map((facet) => facet.top)).toEqual([
      "turquoise",
      "teal",
      "turquoise",
      "teal",
    ]);
  });

  it("shares exact corners: one point, one valley above it", () => {
    for (const facet of vFacets)
      expect(facet.corners).toContainEqual(vCorners.point);
    expect(vCorners.valley[0]).toBe(vCorners.point[0]);
    expect(vCorners.valley[1]).toBeGreaterThan(vCorners.point[1]);
    for (const facet of vFacets) {
      expect(Math.sign(facetCentroid(facet)[0] - vCorners.point[0])).toBe(
        facet.side,
      );
    }
  });

  it("is not mirrored: the right wing rises above the left", () => {
    expect(vCorners.rightTip[1]).toBeGreaterThan(vCorners.leftTip[1]);
  });

  it("fits a centered 2 by 1.625 box with the eye, which the viewBox describes", () => {
    const points = vFacets.flatMap((facet) => facet.corners);
    const xs = points.map(([x]) => x);
    const ys = points.map(([, y]) => y);
    expect(Math.min(...xs)).toBe(-1);
    expect(Math.max(...xs)).toBe(1);
    expect(Math.min(...ys)).toBeCloseTo(-vSize.height / 2, 4);
    const ringTop = vEye.ring.cy + vEye.ring.r + vEye.ring.width / 2;
    expect(ringTop).toBeCloseTo(vSize.height / 2, 2);
    expect(vViewBox).toBe("-1 -0.8125 2 1.625");
  });

  it("keeps the pupil inside the ring and the highlight on its edge", () => {
    const { ring, pupil, highlight } = vEye;
    expect(Math.hypot(pupil.cx - ring.cx, pupil.cy - ring.cy)).toBeLessThan(
      ring.r - pupil.r,
    );
    const gap = Math.hypot(highlight.cx - pupil.cx, highlight.cy - pupil.cy);
    expect(gap).toBeLessThan(pupil.r + highlight.r);
    expect(gap).toBeGreaterThan(pupil.r - highlight.r);
  });

  it("makes one triangle per facet, three vertices each", () => {
    for (const facet of vFacets)
      expect(facetTriangles(facet)).toHaveLength(verticesPerFacet * 2);
    expect(vVertices()).toHaveLength(vFacets.length * verticesPerFacet * 2);
  });

  it("flips y for SVG points", () => {
    const facet = vFacets[0];
    expect(facet && svgPoints(facet)).toBe(
      "-1,-0.3586 -0.6917,0.3877 -0.1485,0.8125",
    );
  });

  it("clips the ring to the region above the V's top edges", () => {
    expect(aboveVPoints()).toBe(
      "-1,-0.8125 1,-0.8125 1,-0.7232 -0.1485,0.3445 -1,-0.3586",
    );
  });
});

describe("edgeLine", () => {
  it("gives the distance from a line", () => {
    const [nx, ny, c] = edgeLine([0, 0], [1, 0]);
    expect(Math.abs(nx * 3 + ny * 2 - c)).toBeCloseTo(2, 10);
  });

  it("reads a rim edge from a facet that has one", () => {
    const base = vFacets[0]!;
    const edge = rimEdge({ ...base, rim: [0, 2] });
    expect(edge).toEqual([base.corners[0], base.corners[2]]);
    const [nx, ny, c] = edgeLine(...edge!);
    for (const [x, y] of edge!) expect(nx * x + ny * y - c).toBeCloseTo(0, 10);
    expect(rimEdge(base)).toBeNull();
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
