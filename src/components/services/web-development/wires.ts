import type { Direction } from "@/lib/i18n/editions";

// The brass wires of the assistant's answer (spec 0023.1, AC-W9): each runs
// from a phrase to the fact it was taken from. Pure, so the section only
// measures and draws. Screen maths, so `left` and `right` are real sides.

/** The sides of a box on the screen. A `DOMRect` is one. */
export interface Sides {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface Wire {
  /** The `d` of an SVG path. */
  path: string;
  /** Where the wire ends, for the small pin on the fact. */
  end: { x: number; y: number };
}

const round = (value: number) => Number(value.toFixed(1)) + 0;

/**
 * A wire from the end of `phrase` to the near edge of `fact`, measured from the
 * corner of `area`, the box that the SVG covers. A phrase that wraps gives its
 * last line: `[...element.getClientRects()].at(-1)`.
 */
export function wireBetween(
  phrase: Sides,
  fact: Sides,
  area: Pick<Sides, "left" | "top">,
  dir: Direction,
): Wire {
  const forward = dir === "ltr" ? 1 : -1;
  const from = {
    x: (forward > 0 ? phrase.right : phrase.left) - area.left,
    y: phrase.bottom - area.top + 1,
  };
  const end = {
    x: (forward > 0 ? fact.left : fact.right) - area.left,
    y: (fact.top + fact.bottom) / 2 - area.top,
  };
  // Short wires still leave and arrive level, so they bend and never kink.
  const bend = forward * Math.max(70, Math.abs(end.x - from.x) * 0.45);
  const point = (x: number, y: number) => `${round(x)} ${round(y)}`;
  return {
    path: `M${point(from.x, from.y)} C${point(from.x + bend, from.y)} ${point(end.x - bend, end.y)} ${point(end.x, end.y)}`,
    end: { x: round(end.x), y: round(end.y) },
  };
}
