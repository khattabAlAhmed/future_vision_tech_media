import {
  pictureIn,
  type Box,
  type Picture,
  type Point,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.5, AC-C12): where each file is, how large and
// how heavy it may be, and where things lie in it. `npm run art:systems` makes
// the files from this list, and pictures.test.ts holds them to it. The places
// on the machine and its plates come from art/machine-layout.mjs; the test
// compares the two.

const picture = pictureIn("systems");

/** The machine from the front, with nothing in it. The same in both directions. */
export interface Machine extends Picture {
  /** Its solid part. Under it is only its shadow. */
  box: Box;
  /** The six bays, row by row from the left. */
  bays: readonly Box[];
  /** The long bay under them. */
  strip: Box;
  /** The sloping desk with the lock, the button and the slot. */
  console: Box;
  /** The brass rails, in stretches that share their ends. */
  rails: readonly (readonly [Point, Point])[];
  /** Where each bay meets its rail, in the order of the bays, the strip last. */
  ports: readonly Point[];
}

/** The wide one, and the tall one for phones. A visit loads one of them. */
export const machinePictures: Readonly<Record<"wide" | "tall", Machine>> = {
  wide: {
    ...picture("machine", 1920, 1320),
    box: [0.0083, 0.0098, 0.9917, 0.9818],
    bays: [
      [0.049, 0.0697, 0.3253, 0.3061],
      [0.3618, 0.0697, 0.6382, 0.3061],
      [0.6747, 0.0697, 0.951, 0.3061],
      [0.049, 0.3576, 0.3253, 0.5939],
      [0.3618, 0.3576, 0.6382, 0.5939],
      [0.6747, 0.3576, 0.951, 0.5939],
    ],
    strip: [0.049, 0.6364, 0.951, 0.7333],
    console: [0.0385, 0.7727, 0.9615, 0.9227],
    rails: [
      [
        [0.1872, 0.3318],
        [0.3436, 0.3318],
      ],
      [
        [0.3436, 0.3318],
        [0.5, 0.3318],
      ],
      [
        [0.5, 0.3318],
        [0.6564, 0.3318],
      ],
      [
        [0.6564, 0.3318],
        [0.8128, 0.3318],
      ],
      [
        [0.1872, 0.3318],
        [0.1872, 0.3061],
      ],
      [
        [0.1872, 0.3318],
        [0.1872, 0.3576],
      ],
      [
        [0.5, 0.3318],
        [0.5, 0.3061],
      ],
      [
        [0.5, 0.3318],
        [0.5, 0.3576],
      ],
      [
        [0.8128, 0.3318],
        [0.8128, 0.3061],
      ],
      [
        [0.8128, 0.3318],
        [0.8128, 0.3576],
      ],
      [
        [0.3436, 0.3318],
        [0.3436, 0.6364],
      ],
      [
        [0.3436, 0.7333],
        [0.3436, 0.7667],
      ],
      [
        [0.6564, 0.3318],
        [0.6564, 0.6364],
      ],
      [
        [0.6564, 0.7333],
        [0.6564, 0.7667],
      ],
      [
        [0.0385, 0.7667],
        [0.3436, 0.7667],
      ],
      [
        [0.3436, 0.7667],
        [0.6564, 0.7667],
      ],
      [
        [0.6564, 0.7667],
        [0.9615, 0.7667],
      ],
    ],
    ports: [
      [0.1872, 0.3061],
      [0.5, 0.3061],
      [0.8128, 0.3061],
      [0.1872, 0.3576],
      [0.5, 0.3576],
      [0.8128, 0.3576],
      [0.5, 0.6364],
    ],
  },
  tall: {
    ...picture("machine-tall", 1000, 1780),
    box: [0.009, 0.0062, 0.991, 0.9888],
    bays: [
      [0.061, 0.0348, 0.473, 0.2281],
      [0.527, 0.0348, 0.939, 0.2281],
      [0.061, 0.2551, 0.473, 0.4483],
      [0.527, 0.2551, 0.939, 0.4483],
      [0.061, 0.4753, 0.473, 0.6685],
      [0.527, 0.4753, 0.939, 0.6685],
    ],
    strip: [0.061, 0.6966, 0.939, 0.7753],
    console: [0.051, 0.8034, 0.949, 0.9556],
    rails: [
      [
        [0.5, 0.1315],
        [0.5, 0.3517],
      ],
      [
        [0.5, 0.3517],
        [0.5, 0.5719],
      ],
      [
        [0.5, 0.5719],
        [0.5, 0.6966],
      ],
      [
        [0.5, 0.7753],
        [0.5, 0.7989],
      ],
      [
        [0.5, 0.1315],
        [0.473, 0.1315],
      ],
      [
        [0.5, 0.1315],
        [0.527, 0.1315],
      ],
      [
        [0.5, 0.3517],
        [0.473, 0.3517],
      ],
      [
        [0.5, 0.3517],
        [0.527, 0.3517],
      ],
      [
        [0.5, 0.5719],
        [0.473, 0.5719],
      ],
      [
        [0.5, 0.5719],
        [0.527, 0.5719],
      ],
      [
        [0.051, 0.7989],
        [0.5, 0.7989],
      ],
      [
        [0.5, 0.7989],
        [0.949, 0.7989],
      ],
    ],
    ports: [
      [0.473, 0.1315],
      [0.527, 0.1315],
      [0.473, 0.3517],
      [0.527, 0.3517],
      [0.473, 0.5719],
      [0.527, 0.5719],
      [0.5, 0.6966],
    ],
  },
};

export const plateColors = [
  "turquoise",
  "amber",
  "coral",
  "cream",
  "teal",
  "ink",
] as const;
export type PlateColor = (typeof plateColors)[number];

/** A part that drops into a bay, for each machine. Its picture is the bay's size. */
export const platePictures = Object.fromEntries(
  plateColors.map((color) => [
    color,
    {
      wide: picture(`plate-${color}`, 640, 377),
      tall: picture(`plate-tall-${color}`, 420, 351),
    },
  ]),
) as Readonly<Record<PlateColor, Readonly<Record<"wide" | "tall", Picture>>>>;

/** The part that fills the long bay. */
export const stripPictures = {
  wide: picture("plate-strip", 1600, 118),
  tall: picture("plate-tall-strip", 900, 143),
} as const;

/** Where a plate lies in its picture, its screen, and the room for its name. */
export interface PlateFrame {
  box: Box;
  screen: Box;
  name: Box;
}
export const plateFrames: Readonly<
  Record<"plate" | "strip", Readonly<Record<"wide" | "tall", PlateFrame>>>
> = {
  plate: {
    wide: {
      box: [0.0094, 0.016, 0.9906, 0.984],
      screen: [0.0452, 0.125, 0.9548, 0.9359],
      name: [0.0678, 0.0321, 0.9322, 0.1154],
    },
    tall: {
      box: [0.0109, 0.0131, 0.9891, 0.9869],
      screen: [0.0522, 0.1352, 0.9478, 0.9491],
      name: [0.0813, 0.0276, 0.9187, 0.1265],
    },
  },
  strip: {
    wide: {
      box: [0.0029, 0.0391, 0.9971, 0.9609],
      screen: [0.0127, 0.3203, 0.9873, 0.8594],
      name: [0.0196, 0.0781, 0.9804, 0.2969],
    },
    tall: {
      box: [0.0051, 0.0321, 0.9949, 0.9679],
      screen: [0.0222, 0.3464, 0.9778, 0.875],
      name: [0.0359, 0.0679, 0.9641, 0.325],
    },
  },
};

/** The shutter: slats that repeat downward, and its foot with the pull. */
export const shutterPictures = {
  slats: { ...picture("shutter", 640, 174), count: 4 },
  foot: {
    ...picture("shutter-foot", 640, 104),
    /** How far down its solid bar begins and ends. */
    bar: [0.0465, 0.4651],
  },
} as const;

/** What stands on the console. `natural` is its width beside the wide machine's. */
export const consolePictures = {
  lock: {
    ...picture("lock", 360, 360),
    box: [0.0625, 0.0583, 0.8792, 0.875] as Box,
    pivot: [0.4708, 0.4667] as Point,
    /** The three marks the key points to. */
    notches: [
      [0.2793, 0.306],
      [0.4708, 0.2167],
      [0.6623, 0.306],
    ] as readonly Point[],
    natural: 0.125,
  },
  key: {
    ...picture("key", 200, 300),
    box: [0.0625, 0.1333, 0.8375, 0.8417] as Box,
    pivot: [0.45, 0.71] as Point,
    tip: [0.45, 0.1465] as Point,
    natural: 0.0694,
  },
  button: {
    up: picture("button-up", 360, 360),
    down: picture("button-down", 360, 360),
    center: [0.4667, 0.4583] as Point,
    natural: 0.125,
  },
  slot: {
    ...picture("slot", 720, 158),
    /** The sheet comes out between the two sides, at this height. */
    mouth: { start: 0.1042, end: 0.8792, top: 0.4571 },
    natural: 0.25,
  },
} as const;

/** The roller. The page may stretch its long middle, from the one to the other. */
export const rollerPicture = {
  ...picture("roller", 1400, 150),
  body: [0.1714, 0.8286],
} as const;

/** The dial of the six stages, and its needle. */
export const dialPictures = {
  dial: {
    ...picture("dial", 800, 800),
    center: [0.5, 0.5] as Point,
    studs: [
      [0.1947, 0.5538],
      [0.2315, 0.345],
      [0.394, 0.2087],
      [0.606, 0.2087],
      [0.7685, 0.345],
      [0.8053, 0.5538],
    ] as readonly Point[],
  },
  needle: {
    ...picture("needle", 160, 400),
    pivot: [0.4833, 0.7333] as Point,
    tip: [0.4833, 0.1667] as Point,
    /** How wide its picture is beside the dial's. */
    natural: 0.2,
  },
} as const;

/** The most each file may weigh, in bytes. */
export const pictureBudgets = {
  large: 84 * 1024,
  piece: 32 * 1024,
} as const;
