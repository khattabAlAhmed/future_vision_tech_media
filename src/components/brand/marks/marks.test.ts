import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { Glyph } from "@/components/brand/glyph";
import type { GlyphName } from "@/components/brand/glyphs/shapes";

import {
  edgesOf,
  isAllowedAngle,
  type ArtPoint,
} from "@/components/brand/art/kit";
import { segmentAngle } from "@/components/brand/art/geometry";

import { MARK_GRID, markShapes, type MarkShape } from "./shapes";

// The mark rules (spec 0020.1, AC-K4, AC-K7): a 48 grid, points between 2
// and 46, no segment under 4 units, exactly one facet, allowed angles only.

const entries = Object.entries(markShapes) as [string, MarkShape][];

const segments = (shape: MarkShape): [ArtPoint, ArtPoint][] => [
  ...(shape.polygons ?? []).flatMap((points) =>
    edgesOf({ points, closed: true }),
  ),
  ...(shape.lines ?? []).flatMap((points) =>
    edgesOf({ points, closed: false }),
  ),
  ...edgesOf({ points: shape.facet, closed: true }),
];

const points = (shape: MarkShape): ArtPoint[] => [
  ...(shape.polygons ?? []).flat(),
  ...(shape.lines ?? []).flat(),
  ...shape.facet,
];

describe("the marks (spec 0020.1)", () => {
  it("the grid is 48 units", () => {
    expect(MARK_GRID).toBe(48);
  });

  it.each(entries)("%s draws only on the V's angles", (_, shape) => {
    const off = segments(shape)
      .map(([a, b]) => segmentAngle(a, b))
      .filter((angle) => !isAllowedAngle(angle));
    expect(off).toEqual([]);
  });

  it.each(entries)(
    "%s stays between 2 and 46 with no short segment",
    (_, shape) => {
      for (const [x, y] of points(shape)) {
        expect(x).toBeGreaterThanOrEqual(2);
        expect(x).toBeLessThanOrEqual(46);
        expect(y).toBeGreaterThanOrEqual(2);
        expect(y).toBeLessThanOrEqual(46);
      }
      for (const [a, b] of segments(shape)) {
        expect(Math.hypot(b[0] - a[0], b[1] - a[1])).toBeGreaterThanOrEqual(4);
      }
    },
  );

  it.each(entries)(
    "%s has exactly one facet, a triangle or more",
    (_, shape) => {
      expect(shape.facet.length).toBeGreaterThanOrEqual(3);
    },
  );

  // covers: AC-6 (spec 0020)
  it.each(entries)("%s renders within 1.5 KB, at 24px or more", (name) => {
    const markup = renderToStaticMarkup(
      createElement(Glyph, { name: name as GlyphName }),
    );
    expect(markup).toContain("data-mark");
    expect(markup).toContain('width="24"');
    expect(new TextEncoder().encode(markup).length).toBeLessThanOrEqual(1536);
  });
});
