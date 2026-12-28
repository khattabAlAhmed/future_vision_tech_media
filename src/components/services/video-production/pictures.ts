import {
  pictureIn,
  type Box,
  type Picture,
  type PictureFile,
  type Point,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.7, AC-V14): where each file is, how large and
// how heavy it may be, and where things lie in it. `npm run art:film` makes the
// files from this list, and pictures.test.ts holds them to it.

const picture = pictureIn("film");

/**
 * A picture the browser adds to others as light. WebP only: it is read as
 * numbers, and AVIF smooths away the small steps in the dark.
 */
const layer = (name: string, width: number, height: number): PictureFile => ({
  src: `/art/film/${name}.webp`,
  width,
  height,
});

/** Where the lamp was drawn, in degrees. 0 is straight behind the glass. */
export const lampStops = [-145, -105, -70, -35, 0, 35, 70, 105, 145] as const;

export const lensNames = [24, 50, 100] as const;
export type LensName = (typeof lensNames)[number];

/** The dusk, and the nine places of the lamp in two tall pictures: 5 and 4. */
export interface LensLayers {
  width: number;
  height: number;
  base: PictureFile;
  lamps: readonly [PictureFile, PictureFile];
}

export interface Lens {
  /** Each layer is stored brighter than it is. This brings it back. */
  gain: { base: number; lamp: number };
  /** Where the steam rises (x, y) and how wide the tea is there. */
  steam: readonly [number, number, number];
  glass: Box;
  wide: LensLayers;
  phone: LensLayers;
}

const layersOf = (
  lens: LensName,
  end: string,
  width: number,
  height: number,
): LensLayers => ({
  width,
  height,
  base: layer(`base-${lens}${end}`, width, height),
  lamps: [
    layer(`lamp-${lens}${end}-1`, width, height * 5),
    layer(`lamp-${lens}${end}-2`, width, height * 4),
  ],
});

const lens = (name: LensName, foot: number, gain: Lens["gain"]): Lens => ({
  gain,
  steam: [0.54, 0.5151, 0.1139],
  glass: [0.4734, 0.475, 0.6066, foot],
  wide: layersOf(name, "", 1200, 675),
  phone: layersOf(name, "-s", 800, 450),
});

export const lenses: Readonly<Record<LensName, Lens>> = {
  24: lens(24, 0.8415, { base: 1.16553, lamp: 1.30286 }),
  50: lens(50, 0.8297, { base: 1.75895, lamp: 1.81697 }),
  100: lens(100, 0.8246, { base: 2.27887, lamp: 2.49439 }),
};

/** The finished first frame: 2.39 to 1, and 4 to 3 for phones. */
export const stagePictures = {
  wide: picture("stage", 1434, 600),
  phone: picture("stage-phone", 1080, 810),
} as const;

/** The first frame in each of the four looks, side by side. */
export const looksPicture = {
  ...picture("looks", 736, 104),
  cells: 4,
} as const;

/** The set from above, with the lamp that rides its rail. */
export const planPictures = {
  plan: {
    ...picture("plan", 900, 900),
    center: [0.5, 0.5] as Point,
    /** From the middle to the rail. */
    rail: 0.3786,
    camera: [0.5, 0.8864] as Point,
  },
  lamp: {
    ...picture("lamp", 264, 264),
    /** A share of the plan's width. */
    size: 0.29,
    /** The point that rides the rail. */
    pivot: [0.5, 0.4084] as Point,
  },
  shadow: {
    ...picture("lamp-shadow", 220, 220),
    offset: [0.014, 0.017] as Point,
  },
} as const;

/** One shot of the advert, before and after its colour. */
export interface ShotPictures {
  draw: Picture;
  flat: Picture;
  final: Picture;
  /** What stays in the frame when it is cut tall or square. */
  focus: Point;
}

const shot = (n: number, focus: Point): ShotPictures => ({
  draw: picture(`shot-${n}-draw`, 1280, 720),
  flat: picture(`shot-${n}-flat`, 1280, 720),
  final: picture(`shot-${n}`, 1280, 720),
  focus,
});

export const shotPictures = [
  /** `later` is the same shot with more windows lit. */
  { ...shot(1, [0.5, 0.5]), later: picture("shot-1b", 1280, 720) },
  shot(2, [0.56, 0.5]),
  {
    ...shot(3, [0.477, 0.5]),
    steam: [0.477, 0.4689, 0.261] as readonly [number, number, number],
  },
  /** `calm` is the empty stone where the café's name stands. */
  { ...shot(4, [0.565, 0.5]), calm: [0.43, 0.765, 0.95, 0.955] as Box },
] as const;

/** The film gate beside the steps, and one frame of the strip in it. */
export const gatePictures = {
  gate: {
    ...picture("gate", 630, 840),
    window: [0.2214, 0.3741, 0.6833, 0.6259] as Box,
    /** The film's two edges, and the height of a frame, in shares of the gate. */
    film: { left: 0.1071, right: 0.7976, pitch: 0.2814 },
    above: [0.0952, 0.0871, 0.8095, 0.28] as Box,
    below: [0.0952, 0.72, 0.8095, 0.9129] as Box,
  },
  strip: {
    ...picture("strip", 600, 326),
    frame: [0.1897, 0.1002, 0.8103, 0.8998] as Box,
  },
} as const;

const KB = 1024;
export const pictureBudgets = {
  still: 64 * KB,
  shot: 96 * KB,
  piece: 92 * KB,
  /** All that one lens asks for: the dusk and the two lamp pictures. */
  live: { wide: 330 * KB, phone: 190 * KB },
} as const;
