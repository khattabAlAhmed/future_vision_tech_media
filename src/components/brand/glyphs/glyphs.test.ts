import { describe, expect, it } from "vitest";

import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";

import {
  atX,
  edge,
  glyphAngles,
  go,
  meet,
  round,
  segmentAngle,
  vEdgeAngles,
  type GlyphPoint,
} from "@/components/brand/art/geometry";
import {
  directionalGlyphs,
  eyeGlyphs,
  glyphNames,
  glyphShapes,
  logoGlyphs,
  type GlyphShape,
} from "./shapes";

// Rounded output (two decimals) on segments of 2 units or more moves an
// angle by well under half a degree.
const TOLERANCE = 0.6;

const near = (a: number, b: number) => {
  const d = Math.abs(a - b) % 180;
  return Math.min(d, 180 - d) <= TOLERANCE;
};

function segments(shape: GlyphShape): [GlyphPoint, GlyphPoint][] {
  const open = (list: readonly GlyphPoint[]) =>
    list.slice(1).map((b, i): [GlyphPoint, GlyphPoint] => [list[i] ?? b, b]);
  const closed = (list: readonly GlyphPoint[]) => {
    const first = list[0];
    const last = list[list.length - 1];
    return first && last
      ? [...open(list), [last, first] as [GlyphPoint, GlyphPoint]]
      : [];
  };
  return [
    ...(shape.polygons ?? []).flatMap(closed),
    ...(shape.lines ?? []).flatMap(open),
    ...(shape.facet ? closed(shape.facet) : []),
  ].map(([a, b]) => [round(a), round(b)]);
}

const allPoints = (shape: GlyphShape): GlyphPoint[] => [
  ...(shape.polygons ?? []).flat(),
  ...(shape.lines ?? []).flat(),
  ...(shape.facet ?? []),
];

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

describe("the glyph set (spec 0019.2)", () => {
  it("has every name AC-G2 lists, and no other", () => {
    const expected = [
      "built",
      "seen",
      "play",
      "pause",
      "quote",
      "arrow",
      "arrow-out",
      "email",
      "phone",
      ...builtServiceGlyphs.map((g) => g.value),
      ...seenServiceGlyphs.map((g) => g.value),
    ];
    expect([...glyphNames].sort()).toEqual([...expected].sort());
  });

  it("only the two arrows mirror in RTL", () => {
    expect([...directionalGlyphs].sort()).toEqual(["arrow", "arrow-out"]);
  });

  it.each(glyphNames)("%s draws only on the allowed angles", (name) => {
    if (logoGlyphs.has(name)) return;
    const allowed = glyphAngles();
    const off = segments(glyphShapes[name])
      .map(([a, b]) => segmentAngle(a, b))
      .filter((angle) => !allowed.some((ok) => near(angle, ok)));
    expect(off).toEqual([]);
  });

  it.each(glyphNames)(
    "%s stays inside the grid with readable details",
    (name) => {
      const shape = glyphShapes[name];
      for (const [x, y] of allPoints(shape)) {
        expect(x).toBeGreaterThanOrEqual(1);
        expect(x).toBeLessThanOrEqual(23);
        expect(y).toBeGreaterThanOrEqual(1);
        expect(y).toBeLessThanOrEqual(23);
      }
      for (const [a, b] of segments(shape)) {
        expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThanOrEqual(2);
      }
      for (const circle of shape.circles ?? []) {
        expect(circle.cx - circle.r).toBeGreaterThanOrEqual(1);
        expect(circle.cx + circle.r).toBeLessThanOrEqual(23);
        expect(circle.r).toBeGreaterThanOrEqual(2);
      }
    },
  );

  it.each(glyphNames)("%s uses circles only if it shows the eye", (name) => {
    const hasCircles = (glyphShapes[name].circles?.length ?? 0) > 0;
    expect(hasCircles).toBe(eyeGlyphs.has(name));
  });

  it("each glyph has at most one facet, with three or more corners", () => {
    for (const name of glyphNames) {
      const facet = glyphShapes[name].facet;
      if (facet) expect(facet.length).toBeGreaterThanOrEqual(3);
    }
  });
});
