import type { Direction } from "@/lib/i18n/editions";
import type { Theme } from "@/lib/theme/theme";

import type { WorldName } from "./pieces";

// The still pictures (spec 0022, AC-2, AC-11): their names, sizes and how the
// page fits them. The live camera (camera.ts) and scripts/art/hero-stills.mjs
// read the same numbers, so the picture and the scene are always one view.

/** `wide` has the text beside the V; `phone` has the world above the text. */
export type Shape = "wide" | "phone";

export const pictureSize = {
  wide: { width: 2100, height: 1000 },
  phone: { width: 1260, height: 980 },
} as const satisfies Record<Shape, { width: number; height: number }>;

/**
 * The files are taller than the world: under it they go on in the page's own
 * colour, so the picture fills the whole first screen behind the text.
 */
export const pictureFile = {
  wide: { width: 2100, height: 1480 },
  phone: { width: 1260, height: 1815 },
} as const satisfies Record<Shape, { width: number; height: number }>;

/** The most a picture may weigh, in bytes. */
export const pictureBudget = { wide: 140 * 1024, phone: 90 * 1024 } as const;

/** Under 1.15 wide to tall the V is centred (landmark-hero.css repeats this query). */
export const wideQuery = "(min-aspect-ratio: 115/100)";

/**
 * On a screen less wide than this the world stops short of its bottom edge,
 * so that the text beside the V keeps its room (as in landmark-hero.css).
 */
export const leastWide = 1.7;

/** Where the V sits across the screen, from -1 to 1. The V never turns round. */
export const shiftFor = { ltr: 0.36, rtl: -0.32 } as const satisfies Record<
  Direction,
  number
>;

/**
 * Which point of the picture stays put when it is cropped, 0 to 1 from the
 * top left: the `object-position`. Across it is the V, so any crop keeps it.
 */
export const anchorFor = (
  shape: Shape,
  shift: number,
): readonly [number, number] =>
  shape === "wide" ? [(1 + shift) / 2, 0.35] : [0.5, 0.5];

export type PictureView = Direction | "phone";

export const pictureName = (
  world: WorldName,
  theme: Theme,
  view: PictureView,
): string => `${world}-${theme}-${view}.webp`;

export const pictureUrl = (
  world: WorldName,
  theme: Theme,
  view: PictureView,
): string => `/art/hero/${pictureName(world, theme, view)}`;
