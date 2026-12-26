import {
  pictureIn,
  type Box,
  type Picture,
  type Point,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.4, AC-A13): where each file is, how large and
// how heavy it may be, and where things lie in it. `npm run art:agents` makes
// the files from this list, and pictures.test.ts holds them to it.

const picture = pictureIn("agents");

/** One thing cut out, so it can stand on anything. `box` is its solid part. */
export interface Cut extends Picture {
  box: Box;
}

/** A part of the lamp, drawn lying flat to the end of its picture. */
export interface LampPart extends Cut {
  shadow: Picture;
  /** How wide its picture is beside the head's: one light, one scale. */
  scale: number;
}

const lampPart = (
  name: string,
  width: number,
  height: number,
  scale: number,
  box: Box,
): LampPart => ({
  ...picture(name, width, height),
  shadow: picture(`${name}-shadow`, width / 4, height / 4),
  scale,
  box,
});

/** The reading lamp, in parts that turn on each other. */
export const lampPictures = {
  base: {
    ...lampPart("lamp-base", 380, 380, 0.8, [0.1244, 0.1244, 0.8756, 0.8756]),
    pivot: [0.5, 0.5] as Point,
  },
  /** From the base to the elbow. Its two ends are the points it turns on. */
  arm: {
    ...lampPart("lamp-arm", 1000, 200, 2.24, [0.0395, 0.32, 0.9605, 0.68]),
    ends: [
      [0.0707, 0.5],
      [0.9293, 0.5],
    ] as readonly [Point, Point],
  },
  /** From the elbow to the head. */
  forearm: {
    ...lampPart(
      "lamp-forearm",
      1000,
      200,
      2.24,
      [0.078, 0.3575, 0.9185, 0.6425],
    ),
    ends: [
      [0.1065, 0.5],
      [0.8935, 0.5],
    ] as readonly [Point, Point],
  },
  head: {
    ...lampPart("lamp-head", 420, 336, 1, [0.06, 0.06, 0.928, 0.94]),
    /** The same head with its light out. It has the same shape and shadow. */
    off: picture("lamp-head-off", 420, 336),
    /** Where it hangs on the forearm, and where its light comes from. */
    joint: [0.1168, 0.5] as Point,
    eye: [0.5768, 0.5] as Point,
  },
} as const;

/** A sheet on the desk. `text` is the part that is free for words. */
export interface Paper extends Cut {
  text: Box;
}

const paper = (name: string, box: Box, text: Box): Paper => ({
  ...picture(`doc-${name}`, 640, 540),
  box,
  text,
});

export const paperPictures = {
  delivery: paper(
    "delivery",
    [0.0406, 0.0204, 0.9742, 0.9694],
    [0.095, 0.125, 0.885, 0.87],
  ),
  returns: paper(
    "returns",
    [0.0422, 0.0231, 0.9578, 0.9648],
    [0.1, 0.205, 0.9, 0.95],
  ),
  warranty: paper(
    "warranty",
    [0.0289, 0.0333, 0.9938, 0.9898],
    [0.09, 0.095, 0.872, 0.838],
  ),
  branches: paper(
    "branches",
    [0.0289, 0.0343, 0.9727, 0.9667],
    [0.09, 0.085, 0.91, 0.89],
  ),
  rules: paper(
    "rules",
    [0.0305, 0.0361, 0.9695, 0.9639],
    [0.1, 0.115, 0.9, 0.885],
  ),
  orders: paper(
    "orders",
    [0.0242, 0.0324, 0.9758, 0.9769],
    [0.1, 0.11, 0.9, 0.855],
  ),
} as const;

/** What stands on the desk beside the papers. */
export const deskPictures = {
  /** The printer: its paper comes out at x, between the two heights. */
  tape: {
    ...picture("tape", 420, 175),
    slot: { x: 0.9802, top: 0.2521, bottom: 0.7256 },
  },
  /** The team's tray. The slips lie on its floor. */
  tray: {
    ...picture("tray", 640, 480),
    floor: [0.0906, 0.1125, 0.9094, 0.8458] as Box,
  },
  bell: picture("bell", 260, 260),
} as const;

const jack = picture("jack", 200, 240);

/** The switchboard: a socket with its small lamp, and the plug of the cord. */
export const boardPictures = {
  jack: {
    ...jack,
    lit: picture("jack-lit", 200, 240),
    hole: [0.5, 0.5963] as Point,
  },
  plug: {
    ...picture("plug", 420, 120),
    tip: [0.0485, 0.5] as Point,
    /** Where the cord leaves it, and how thick the cord is (of its height). */
    cord: [0.9834, 0.5] as Point,
    cordThick: 0.1982,
  },
} as const;

/** The hanging lamps over the stages. Both have one shape. */
export const pendantPictures = {
  on: picture("pendant-on", 360, 432),
  off: picture("pendant-off", 360, 432),
} as const;

/** The most each file may weigh, in bytes. */
export const pictureBudgets = { piece: 32 * 1024, shadow: 2 * 1024 } as const;
