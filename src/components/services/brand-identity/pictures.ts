import {
  pictureIn,
  type Box,
  type Picture,
  type PictureFile,
  type Point,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.6, AC-B12): where each file is, how large and
// how heavy it may be, and where things lie in it. `npm run art:identity`
// makes the files from this list, and pictures.test.ts holds them to it.

const picture = pictureIn("identity");

/**
 * A picture the browser adds to others as light. WebP only: it is read as
 * numbers, and AVIF smooths away the small steps in the dark.
 */
const layer = (name: string, width: number, height: number): PictureFile => ({
  src: `/art/identity/${name}.webp`,
  width,
  height,
});

export const windowNames = ["flower", "branch", "lattice"] as const;
export type WindowName = (typeof windowNames)[number];

/** Top left, top right, bottom right, bottom left. */
export type Corners = readonly [Point, Point, Point, Point];

/** One view of the room: a wide one, and a square one for phones. */
export interface RoomView {
  width: number;
  height: number;
  base: PictureFile;
  tint: PictureFile;
  /** Four grey pictures in one, top to bottom: the three colours and the milk. */
  lights: Record<WindowName, PictureFile>;
  /** Each layer is stored brighter than it is. This brings it back. */
  gain: { light: number; milk: number; base: number };
  /** Where the prints lie, as the room is drawn: with its words on the left. */
  sign: Corners;
  card: Corners;
  boxFront: Corners;
  boxSide: Corners;
  window: Box;
  /** The finished first view, by the language of the page. */
  still: { ar: Picture; en: Picture };
}

const gain = { light: 5, milk: 5, base: 0.5 } as const;

const lights = (width: number, height: number, end = "") => ({
  flower: layer(`light-flower${end}`, width, height * 4),
  branch: layer(`light-branch${end}`, width, height * 4),
  lattice: layer(`light-lattice${end}`, width, height * 4),
});

export const roomViews: Readonly<Record<"wide" | "phone", RoomView>> = {
  wide: {
    width: 1600,
    height: 900,
    base: layer("base", 1600, 900),
    tint: layer("tint", 1600, 900),
    lights: lights(1600, 900),
    gain,
    sign: [
      [0.6112, 0.5053],
      [0.836, 0.5053],
      [0.836, 0.6535],
      [0.6112, 0.6535],
    ],
    card: [
      [0.4802, 0.6297],
      [0.589, 0.6331],
      [0.5861, 0.7499],
      [0.4762, 0.7444],
    ],
    boxFront: [
      [0.3688, 0.5569],
      [0.4685, 0.5523],
      [0.4685, 0.7989],
      [0.3688, 0.812],
    ],
    boxSide: [
      [0.3476, 0.5526],
      [0.3688, 0.5569],
      [0.3688, 0.812],
      [0.3476, 0.7996],
    ],
    window: [0.8646, 0.0504, 0.9872, 0.4405],
    still: {
      ar: picture("stage-ar", 1600, 900),
      en: picture("stage-en", 1600, 900),
    },
  },
  phone: {
    width: 1000,
    height: 1000,
    base: layer("base-phone", 1000, 1000),
    tint: layer("tint-phone", 1000, 1000),
    lights: lights(1000, 1000, "-phone"),
    gain,
    sign: [
      [0.4517, 0.5691],
      [0.8078, 0.5691],
      [0.8078, 0.7012],
      [0.4517, 0.7012],
    ],
    card: [
      [0.242, 0.6799],
      [0.4116, 0.683],
      [0.4052, 0.787],
      [0.2338, 0.7822],
    ],
    boxFront: [
      [0.0594, 0.615],
      [0.223, 0.611],
      [0.223, 0.8307],
      [0.0594, 0.8424],
    ],
    boxSide: [
      [0.0312, 0.6112],
      [0.0594, 0.615],
      [0.0594, 0.8424],
      [0.0312, 0.8314],
    ],
    window: [0.8511, 0.1638, 0.9908, 0.5113],
    still: {
      ar: picture("stage-phone-ar", 1000, 1000),
      en: picture("stage-phone-en", 1000, 1000),
    },
  },
};

/** How the light is added up (see the engine). */
export const roomMix = { white: 0.01, lift: 0.3 } as const;

/** The eight pieces of glass side by side, in the order of the glass list. */
export const glassPicture = {
  ...picture("glass", 960, 240),
  cells: 8,
} as const;

/** The window of six panes beside the steps, and the light of each pane. */
export const fanPictures = {
  off: picture("fan-off", 900, 530),
  panes: [1, 2, 3, 4, 5, 6].map((n) => picture(`fan-${n}`, 900, 530)),
  /** The middle of each pane, from the left. */
  centers: [
    [0.2682, 0.7209],
    [0.3303, 0.5382],
    [0.4379, 0.4328],
    [0.5621, 0.4328],
    [0.6697, 0.5382],
    [0.7318, 0.7209],
  ] as readonly Point[],
} as const;

const KB = 1024;
export const pictureBudgets = {
  still: 64 * KB,
  piece: 44 * KB,
  /** All that one window asks for: base, tint and its light. */
  live: { wide: 330 * KB, phone: 210 * KB },
} as const;
