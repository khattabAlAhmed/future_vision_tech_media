import {
  pictureIn,
  type Box,
  type Picture,
  type Point,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.2, AC-S11): where each file is, how large and
// how heavy it may be, and where its solid parts lie. `npm run art:store`
// makes the files from this list, and pictures.test.ts holds them to it.

const picture = pictureIn("store");

export const goodNames = ["jar", "comb", "gift"] as const;
export type GoodName = (typeof goodNames)[number];

/** A product on its shelf card. Its edges fade into the card's pale blue. */
export const goodPictures: Readonly<Record<GoodName, Picture>> = {
  jar: picture("jar", 720, 720),
  comb: picture("comb", 720, 720),
  gift: picture("gift", 720, 720),
};

/** One thing cut out, so it can stand on anything. */
export interface Piece extends Picture {
  /** Its solid part, so it stands exactly on whatever it is put on. */
  box: Box;
}

const piece = (name: string, side: number, box: Box): Piece => ({
  ...picture(name, side, side),
  box,
});

/** A product on the owner's shelf, and the parcel that leaves the shop. */
export const pieces: Readonly<Record<GoodName | "parcel", Piece>> = {
  jar: piece("jar-cut", 400, [0.163, 0.042, 0.84, 0.957]),
  comb: piece("comb-cut", 400, [0.048, 0.144, 0.952, 0.904]),
  gift: piece("gift-cut", 400, [0.086, 0.127, 0.927, 0.977]),
  parcel: piece("parcel-cut", 520, [0.056, 0.202, 0.938, 0.82]),
};

/** The balance, in parts that turn and hang on their own. */
export const scalePictures = {
  post: {
    ...piece("scale-post", 1000, [0.26, 0.07, 0.74, 0.988]),
    pivot: [0.5, 0.1558] as Point,
  },
  beam: {
    ...piece("scale-beam", 1000, [0.028, 0.307, 0.972, 0.672]),
    pivot: [0.5, 0.4271] as Point,
    /** Where the pans hang. */
    ends: [
      [0.0522, 0.4417],
      [0.9478, 0.4417],
    ] as readonly [Point, Point],
  },
  pan: {
    ...piece("scale-pan", 1000, [0.126, 0.052, 0.874, 0.958]),
    hook: [0.5, 0.0705] as Point,
    /** The left and the right of its floor, and how far down it lies. */
    floor: [0.2554, 0.7446, 0.891] as const,
  },
} as const;

/** A weight for a ready made platform (a), and one for a custom store (b). */
export const weightPictures = {
  a: piece("weight-a", 300, [0.154, 0.067, 0.846, 0.972]),
  b: piece("weight-b", 300, [0.154, 0.067, 0.846, 0.972]),
} as const;

/** The parts were drawn at sizes of their own: each one beside the post. */
export const scaleRatios = {
  beam: 0.9744,
  pan: 0.5897,
  weight: 0.2974,
} as const;

/** The most each file may weigh, in bytes. */
export const pictureBudgets = {
  good: 60 * 1024,
  piece: 40 * 1024,
  scale: 75 * 1024,
} as const;
