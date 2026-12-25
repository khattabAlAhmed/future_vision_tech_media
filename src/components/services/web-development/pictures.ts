import type { Direction, Locale } from "@/lib/i18n/editions";

import type { SampleTheme } from "./sample-parts";

// The page's pictures (spec 0023.1, AC-W4, AC-W8, AC-W16): where each file is,
// how large and how heavy it may be. `npm run art:web` makes them from this
// list, and pictures.test.ts holds the files to it.

export interface PictureFile {
  src: string;
  width: number;
  height: number;
}

/** One picture as AVIF, with a WebP for browsers that cannot read AVIF. */
export interface Picture {
  avif: PictureFile;
  webp: PictureFile;
}

const picture = (name: string, width: number, height: number): Picture => ({
  avif: { src: `/art/web/${name}.avif`, width, height },
  webp: { src: `/art/web/${name}.webp`, width, height },
});

/** The V from the front, cut out: every place that shows it uses this file. */
export const frontPicture = picture("front", 1000, 1000);

/** Its soft shadow alone, to lay on the picture's ground beside the V. */
export const shadowPicture = picture("shadow", 420, 420);

/**
 * The turn of the V: 22 frames in rows of 6, from the front (frame 0) to 44
 * degrees. A background picture, placed with `turnSheetSize` and
 * `turnFramePosition` from pose.ts.
 */
export const turnSheet = {
  columns: 6,
  rows: 4,
  frames: 22,
  cell: 460,
} as const;

const sheet = (dir: Direction): PictureFile => ({
  src: `/art/web/turn-${dir}.avif`,
  width: turnSheet.columns * turnSheet.cell,
  height: turnSheet.rows * turnSheet.cell,
});

/**
 * One sheet for each reading direction, since the V is never mirrored. AVIF
 * only: decode it first, and where that fails the V keeps its front picture.
 */
export const turnPictures: Readonly<Record<Locale, PictureFile>> = {
  ar: sheet("rtl"),
  en: sheet("ltr"),
};

/** The sample roastery's table, 4 to 3, for phones and for wider screens. */
export const samplePictures: Readonly<
  Record<SampleTheme, { small: Picture; large: Picture }>
> = {
  day: sample("day"),
  night: sample("night"),
  ramadan: sample("ramadan"),
};

function sample(theme: SampleTheme) {
  return {
    small: picture(`coffee-${theme}-720`, 720, 540),
    large: picture(`coffee-${theme}-1440`, 1440, 1080),
  };
}

/** The most each file may weigh, in bytes. */
export const pictureBudgets = {
  front: 80 * 1024,
  shadow: 20 * 1024,
  turn: 300 * 1024,
  sampleSmall: 30 * 1024,
  sampleLarge: 60 * 1024,
} as const;
