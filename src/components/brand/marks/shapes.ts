// The marks (spec 0020.1, AC-K4): the small images in menus, labels and
// buttons, on a 48 unit grid (points between 2 and 46), a 2px screen stroke
// in currentColor and exactly one solid facet. Each service mark is the
// simplest outline of its scene. `marks.test.ts` checks every rule.
//
// Migration (spec 0020, phase 1): `Glyph` draws a mark when one exists here
// and the old 24 grid glyph otherwise, until every name has its mark.

import { plateCorners, type ArtPoint } from "@/components/brand/art/kit";
import type { GlyphName } from "@/components/brand/glyphs/shapes";

export interface MarkShape {
  /** Closed outlines, stroked. */
  polygons?: readonly (readonly ArtPoint[])[];
  /** Open lines, stroked. */
  lines?: readonly (readonly ArtPoint[])[];
  /** Exactly one solid facet, never stroked. */
  facet: readonly ArtPoint[];
}

export const MARK_GRID = 48;

const below = ([x, y]: ArtPoint, dy: number): ArtPoint => [x, y + dy];

/** The website mark: the scene's main plate, with the plate below it echoed. */
function web(): MarkShape {
  const { left, top, right, bottom } = plateCorners([24, 17.5], 40);
  const depth = 4;
  const echo = depth + 6;
  return {
    polygons: [
      [left, top, right, bottom],
      [left, bottom, below(bottom, depth), below(left, depth)],
      [bottom, right, below(right, depth), below(bottom, depth)],
    ],
    lines: [
      [top, bottom],
      [below(left, echo), below(bottom, echo), below(right, echo)],
    ],
    facet: [left, top, bottom],
  };
}

export const markShapes: Partial<Record<GlyphName, MarkShape>> = {
  web: web(),
};
