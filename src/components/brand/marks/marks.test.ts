import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { segmentAngle, round } from "@/components/brand/art/geometry";
import {
  edgesOf,
  isAllowedAngle,
  type ArtPoint,
} from "@/components/brand/art/kit";
import { Glyph } from "@/components/brand/glyph";
import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";

import {
  directionalGlyphs,
  eyeGlyphs,
  glyphNames,
  isPupil,
  logoGlyphs,
  MARK_GRID,
  markShapes,
  type GlyphName,
  type MarkShape,
} from "./shapes";

// The mark rules (spec 0020.1, AC-K4, AC-K7): a 48 grid, points between 2
// and 46, no segment under 4 units, exactly one solid facet, allowed angles
// only, circles only in the eye marks, only the arrows directional.

const entries = glyphNames.map((name) => [name, markShapes[name]] as const);

const segments = (shape: MarkShape): [ArtPoint, ArtPoint][] =>
  [
    ...(shape.polygons ?? []).flatMap((points) =>
      edgesOf({ points, closed: true }),
    ),
    ...(shape.lines ?? []).flatMap((points) =>
      edgesOf({ points, closed: false }),
    ),
    ...(isPupil(shape.facet)
      ? []
      : edgesOf({ points: shape.facet, closed: true })),
  ].map(([a, b]): [ArtPoint, ArtPoint] => [round(a), round(b)]);

const points = (shape: MarkShape): ArtPoint[] => {
  const circles = [
    shape.ring,
    ...(isPupil(shape.facet) ? [shape.facet.pupil] : []),
  ].flatMap((c): ArtPoint[] =>
    c
      ? [
          [c.cx - c.r, c.cy - c.r],
          [c.cx + c.r, c.cy + c.r],
        ]
      : [],
  );
  return [
    ...(shape.polygons ?? []).flat(),
    ...(shape.lines ?? []).flat(),
    ...(isPupil(shape.facet) ? [] : shape.facet),
    ...circles,
  ];
};

describe("the marks (spec 0020.1)", () => {
  it("the grid is 48 units", () => {
    expect(MARK_GRID).toBe(48);
  });

  it("has every name AC-K4 lists, and no other", () => {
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
      "chat",
      ...builtServiceGlyphs.map((g) => g.value),
      ...seenServiceGlyphs.map((g) => g.value),
      "contract",
      "payment",
      "meetings",
      "reply",
      "remote",
    ];
    expect([...glyphNames].sort()).toEqual([...expected].sort());
  });

  it("only the two arrows mirror in RTL", () => {
    expect([...directionalGlyphs].sort()).toEqual(["arrow", "arrow-out"]);
  });

  it.each(entries)("%s draws only on the V's angles", (name, shape) => {
    if (logoGlyphs.has(name)) return;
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

  it.each(entries)("%s has exactly one solid facet", (_, shape) => {
    if (isPupil(shape.facet)) {
      expect(shape.facet.pupil.r).toBeGreaterThan(shape.facet.cut.r);
    } else {
      expect(shape.facet.length).toBeGreaterThanOrEqual(3);
    }
  });

  it.each(entries)(
    "%s uses circles only if it shows the eye",
    (name, shape) => {
      const hasCircles = Boolean(shape.ring) || isPupil(shape.facet);
      expect(hasCircles).toBe(eyeGlyphs.has(name));
    },
  );

  // covers: AC-6 (spec 0020), AC-K5
  it.each(glyphNames)("%s renders within 1.5 KB at 24, 32 and 48", (name) => {
    for (const [size, px] of [
      ["sm", 24],
      ["md", 32],
      ["lg", 48],
    ] as const) {
      const markup = renderToStaticMarkup(
        createElement(Glyph, { name: name as GlyphName, size }),
      );
      expect(markup).toContain("data-mark");
      expect(markup).toContain(`width="${px}"`);
      expect(new TextEncoder().encode(markup).length).toBeLessThanOrEqual(1536);
    }
  });

  it("defaults to 24px, the smallest a mark is shown", () => {
    const markup = renderToStaticMarkup(createElement(Glyph, { name: "web" }));
    expect(markup).toContain('width="24"');
  });
});
