import type { SampleSize } from "./sample-parts";

// How wide the sample site is for a place of the handle, 0 to 1 (spec 0023.1,
// AC-W7). why.css does the same sum and moves everything on the screen, so the
// first size needs no code. These lines only name the size and find the place
// of each button. Pure.

/** The room of the bench, as why.css sees it. */
export interface Bench {
  /** The width of the bench, in pixels. */
  full: number;
  /** A window under 35rem: the sample stands from edge to edge. */
  isNarrow: boolean;
}

const phoneWidth = 360;
const tabletWidth = 740;
/** A narrower bench shows the computer's layout at a smaller scale. */
const computerWidth = 1100;

const ends = ({ full, isNarrow }: Bench) => ({
  from: isNarrow ? full : phoneWidth,
  to: Math.max(full, computerWidth),
});

/** The width that the sample is laid out at. */
export function widthAt(place: number, bench: Bench): number {
  const { from, to } = ends(bench);
  return from + (to - from) * place;
}

/** The size's name, at the same widths where the sample's layout changes. */
export function sizeAt(place: number, bench: Bench): SampleSize {
  const width = widthAt(place, bench);
  return width <= 560 ? "phone" : width <= 900 ? "tablet" : "computer";
}

/** Where the handle stands for a size. */
export function placeOf(size: SampleSize, bench: Bench): number {
  const { from, to } = ends(bench);
  if (size === "phone") return 0;
  return size === "tablet" ? (tabletWidth - from) / (to - from) : 1;
}
