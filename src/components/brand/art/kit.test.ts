import { describe, expect, it } from "vitest";

import { vEye } from "@/components/hero/v3d/geometry";

import { artProblems } from "./checks";
import { atX, edge, go, segmentAngle } from "./geometry";
import {
  angleMark,
  boardOf,
  dimension,
  eye,
  facet,
  isAllowedAngle,
  leader,
  line,
  plate,
  plateCorners,
  qamariya,
  qamariyaRings,
} from "./kit";

// The kit helpers (spec 0020.1, AC-K1, AC-K7).

const near = (a: number, b: number, eps = 0.01) => Math.abs(a - b) < eps;

describe("boardOf", () => {
  it("gives the three layer boards", () => {
    expect(boardOf("hero")).toEqual({ width: 960, height: 720 });
    expect(boardOf("scene")).toEqual({ width: 640, height: 480 });
    expect(boardOf("mark")).toEqual({ width: 48, height: 48 });
  });
});

describe("angles", () => {
  it("allows the V's angles and refuses stock isometric 30", () => {
    for (const ok of [0, 90, 35.7, 42.9, 63.3, 112.4, 140.5, 142]) {
      expect(isAllowedAngle(ok)).toBe(true);
    }
    expect(isAllowedAngle(30)).toBe(false);
    expect(isAllowedAngle(150)).toBe(false);
  });
});

describe("facet and line", () => {
  it("facet keeps a triangle on allowed angles", () => {
    const a = [10, 40] as const;
    const b = go(a, 0, 20);
    const c = atX(a, edge.a, b[0]);
    expect(facet([a, b, c]).kind).toBe("facet");
  });

  it("throws on an edge outside the V's angles", () => {
    expect(() =>
      facet([
        [0, 0],
        [10, 0],
        [10, 10],
      ]),
    ).toThrow(/not one of the V's angles/);
    expect(() => line([[0, 0], go([0, 0], 30, 10)])).toThrow();
  });
});

describe("plate", () => {
  const corners = plateCorners([100, 100], 200);

  it("has a vertical diagonal and top edges at 35.7 and 142.0", () => {
    expect(near(corners.top[0], corners.bottom[0])).toBe(true);
    expect(near(corners.right[0] - corners.left[0], 200)).toBe(true);
    expect(near(segmentAngle(corners.left, corners.top), edge.a)).toBe(true);
    expect(near(segmentAngle(corners.top, corners.right), edge.f)).toBe(true);
    expect(near(segmentAngle(corners.right, corners.bottom), edge.a)).toBe(
      true,
    );
    expect(near(segmentAngle(corners.bottom, corners.left), edge.f)).toBe(true);
  });

  it("is two solid facets and two side faces, all on allowed angles", () => {
    const slab = plate([100, 100], 200, 10);
    expect(slab.polys.map((poly) => poly.fill)).toEqual([
      "dark",
      "dark",
      "light",
      "dark",
    ]);
    expect(artProblems([slab], "scene")).toEqual([]);
  });

  it("as an outline, fills with the ground so plates behind stay hidden", () => {
    const outline = plate([100, 100], 200, 10, { solid: false });
    expect(outline.polys.every((poly) => poly.fill === "lead")).toBe(true);
  });
});

describe("eye", () => {
  it("keeps the logo's ring to pupil proportion", () => {
    const shape = eye([50, 50], 30);
    const [ring, pupil] = shape.circles ?? [];
    expect(ring?.r).toBe(30);
    expect(near((pupil?.r ?? 0) / 30, vEye.pupil.r / vEye.ring.r)).toBe(true);
    expect(artProblems([shape], "scene")).toEqual([]);
  });
});

describe("qamariya", () => {
  const window = qamariya([320, 300], 200);

  it("has 10 outer and 6 inner panes, each split into two triangles", () => {
    expect(window.polys).toHaveLength((10 + 6) * 2);
    expect(window.polys.every((poly) => poly.points.length === 3)).toBe(true);
  });

  it("keeps its own radii and radial steps", () => {
    expect(window.circles?.[0]?.r).toBeCloseTo(200 * qamariyaRings.hub);
    expect(artProblems([window], "scene")).toEqual([]);
  });

  it("reports a pane moved off its ring", () => {
    const [first, ...rest] = window.polys;
    if (!first) throw new Error("no pane");
    const moved = {
      ...window,
      polys: [
        { ...first, points: first.points.map(([x, y]) => [x + 9, y] as const) },
        ...rest,
      ],
    };
    expect(artProblems([moved], "scene").length).toBeGreaterThan(0);
  });
});

describe("annotations", () => {
  it("are outline only, in the note colour", () => {
    const notes = [
      dimension([10, 10], [10, 90]),
      leader([
        [0, 0],
        [40, 0],
      ]),
      angleMark([50, 50], 0, edge.a, 20),
    ];
    for (const note of notes) {
      expect(note.kind).toBe("annotation");
      expect(note.polys.every((poly) => !poly.fill)).toBe(true);
    }
    expect(artProblems(notes, "scene")).toEqual([]);
  });

  it("dimension ticks cross the line", () => {
    const [, tick] = dimension([10, 10], [10, 90], 6).polys;
    expect(near(segmentAngle(...(tick?.points as [never, never])), 0)).toBe(
      true,
    );
  });
});
