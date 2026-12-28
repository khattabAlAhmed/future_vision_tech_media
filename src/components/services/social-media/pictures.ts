import {
  pictureIn,
  type Picture,
  type PictureFile,
} from "../shared/pictures.ts";

// The page's pictures (spec 0023.8, AC-H16): where each file is, how large and
// how heavy it may be, and where things lie in it. `npm run art:social` makes
// the files from this list, and pictures.test.ts holds them to it. The windows
// come from art/house-layout.mjs; the test compares the two.

const picture = pictureIn("social");

/**
 * A picture the browser adds to others as light, or reads as numbers. WebP
 * only: AVIF smooths away the small steps in the dark.
 */
const layer = (name: string, width: number, height: number): PictureFile => ({
  src: `/art/social/${name}.webp`,
  width,
  height,
});

/** Part of a picture: from its left, from its top, its width, its height, from 0 to 1. */
export type Area = readonly [number, number, number, number];
type Spot = readonly [number, number];

export type View = "wide" | "phone";

/** One of the thirty windows of the house. */
export interface HouseWindow {
  /** The whole window, with the half moon over it. */
  box: Area;
  /** What is seen of the room behind it. The small picture of a post stands here. */
  room: Area;
  /** The height of its sill, from the top of the picture. */
  sill: number;
}

export interface House {
  width: number;
  height: number;
  /** Each layer is stored brighter or darker than it is. This brings it back. */
  gain: { base: number; light: number };
  /** The dusk, with every lamp out. */
  base: PictureFile;
  /**
   * The lamps, white, in four pictures one under the other. Window (row,
   * column) is in number (row % 2) * 2 + (column % 2).
   */
  light: PictureFile;
  /** From day 1, row by row from the top left. In Arabic the page mirrors them. */
  windows: readonly HouseWindow[];
}

const gain = { base: 0.25, light: 3.2 };

/** The left and the top of the window, its room, and its sill. */
type Row = readonly [number, number, number, number, number, number, number];
const windowsOf = (
  [width, height]: Spot,
  rows: readonly Row[],
): readonly HouseWindow[] =>
  rows.map(([left, top, x, y, w, h, sill]) => ({
    box: [left, top, width, height],
    room: [x, y, w, h],
    sill,
  }));

export const houses: Readonly<Record<View, House>> = {
  wide: {
    width: 1920,
    height: 1080,
    gain,
    base: layer("base", 1920, 1080),
    light: layer("light", 1728, 3888),
    windows: windowsOf(
      [0.0438, 0.1054],
      [
        [0.5271, 0.109, 0.5353, 0.162, 0.025, 0.0476, 0.2102],
        [0.609, 0.1104, 0.6163, 0.1635, 0.0248, 0.0476, 0.2116],
        [0.6911, 0.1098, 0.6983, 0.1628, 0.0238, 0.0476, 0.211],
        [0.7718, 0.1093, 0.779, 0.1624, 0.0229, 0.0476, 0.2105],
        [0.8539, 0.1098, 0.8609, 0.1628, 0.0219, 0.0476, 0.211],
        [0.5282, 0.2542, 0.5363, 0.3054, 0.025, 0.0493, 0.3558],
        [0.6098, 0.255, 0.6171, 0.3062, 0.0248, 0.0493, 0.3566],
        [0.6905, 0.2541, 0.6977, 0.3053, 0.0238, 0.0493, 0.3556],
        [0.7724, 0.2554, 0.7795, 0.3066, 0.0229, 0.0493, 0.357],
        [0.8538, 0.2545, 0.8608, 0.3058, 0.0219, 0.0493, 0.3561],
        [0.5286, 0.3985, 0.5367, 0.4478, 0.025, 0.05, 0.5004],
        [0.6087, 0.3991, 0.616, 0.4484, 0.0248, 0.05, 0.501],
        [0.6914, 0.3987, 0.6986, 0.4481, 0.0238, 0.05, 0.5007],
        [0.7723, 0.399, 0.7795, 0.4483, 0.0229, 0.05, 0.5009],
        [0.8541, 0.3983, 0.8612, 0.4476, 0.0219, 0.05, 0.5002],
        [0.5277, 0.5441, 0.5358, 0.5916, 0.025, 0.05, 0.6464],
        [0.6098, 0.5441, 0.6172, 0.5916, 0.0248, 0.05, 0.6464],
        [0.6902, 0.5442, 0.6974, 0.5917, 0.0238, 0.05, 0.6465],
        [0.772, 0.5442, 0.7791, 0.5917, 0.0229, 0.05, 0.6465],
        [0.8542, 0.5436, 0.8612, 0.5911, 0.0219, 0.05, 0.646],
        [0.5283, 0.6876, 0.5364, 0.7333, 0.025, 0.05, 0.7903],
        [0.6086, 0.6889, 0.6159, 0.7345, 0.0248, 0.05, 0.7916],
        [0.6908, 0.6884, 0.698, 0.734, 0.0238, 0.05, 0.7911],
        [0.772, 0.689, 0.7791, 0.7347, 0.0229, 0.05, 0.7917],
        [0.8541, 0.6893, 0.8612, 0.7349, 0.0219, 0.05, 0.792],
        [0.5277, 0.8334, 0.5358, 0.8775, 0.025, 0.0496, 0.9365],
        [0.6096, 0.8322, 0.6169, 0.8763, 0.0248, 0.0496, 0.9352],
        [0.6907, 0.8337, 0.698, 0.8779, 0.0238, 0.0496, 0.9368],
        [0.7719, 0.8335, 0.7791, 0.8776, 0.0229, 0.0496, 0.9366],
        [0.8533, 0.8332, 0.8603, 0.8773, 0.0219, 0.0496, 0.9363],
      ],
    ),
  },
  phone: {
    width: 1000,
    height: 1240,
    gain,
    base: layer("base-s", 1000, 1240),
    light: layer("light-s", 820, 4068),
    windows: windowsOf(
      [0.0971, 0.1141],
      [
        [0.0894, 0.0926, 0.1126, 0.15, 0.0554, 0.0515, 0.2021],
        [0.2707, 0.0942, 0.2915, 0.1516, 0.0554, 0.0516, 0.2037],
        [0.4525, 0.0935, 0.471, 0.1509, 0.0554, 0.0515, 0.203],
        [0.6313, 0.093, 0.6476, 0.1504, 0.0554, 0.0515, 0.2025],
        [0.8131, 0.0934, 0.8291, 0.1509, 0.0532, 0.0515, 0.203],
        [0.0918, 0.2498, 0.1149, 0.3052, 0.0554, 0.0534, 0.3597],
        [0.2725, 0.2507, 0.2933, 0.3061, 0.0554, 0.0534, 0.3606],
        [0.4512, 0.2496, 0.4697, 0.305, 0.0554, 0.0534, 0.3595],
        [0.6326, 0.2511, 0.6489, 0.3065, 0.0554, 0.0534, 0.361],
        [0.8128, 0.2501, 0.8289, 0.3056, 0.0532, 0.0534, 0.3601],
        [0.0926, 0.4059, 0.1157, 0.4593, 0.0554, 0.0541, 0.5163],
        [0.2701, 0.4066, 0.2909, 0.46, 0.0554, 0.0541, 0.5169],
        [0.4531, 0.4062, 0.4716, 0.4596, 0.0554, 0.0541, 0.5165],
        [0.6324, 0.4064, 0.6487, 0.4599, 0.0554, 0.0541, 0.5168],
        [0.8136, 0.4057, 0.8297, 0.4591, 0.0532, 0.0541, 0.5161],
        [0.0907, 0.5635, 0.1138, 0.6149, 0.0554, 0.0541, 0.6743],
        [0.2726, 0.5635, 0.2934, 0.6149, 0.0554, 0.0541, 0.6743],
        [0.4505, 0.5636, 0.469, 0.615, 0.0554, 0.0541, 0.6744],
        [0.6317, 0.5636, 0.648, 0.615, 0.0554, 0.0541, 0.6744],
        [0.8137, 0.563, 0.8298, 0.6145, 0.0532, 0.0541, 0.6738],
        [0.092, 0.7189, 0.1151, 0.7683, 0.0554, 0.0541, 0.83],
        [0.2699, 0.7202, 0.2907, 0.7696, 0.0554, 0.0541, 0.8314],
        [0.4519, 0.7197, 0.4704, 0.7691, 0.0554, 0.0541, 0.8309],
        [0.6317, 0.7204, 0.6479, 0.7698, 0.0554, 0.0541, 0.8316],
        [0.8136, 0.7207, 0.8297, 0.7701, 0.0532, 0.0541, 0.8319],
        [0.0907, 0.8766, 0.1138, 0.9244, 0.0554, 0.0537, 0.9882],
        [0.272, 0.8753, 0.2928, 0.9231, 0.0554, 0.0537, 0.9869],
        [0.4517, 0.877, 0.4702, 0.9248, 0.0554, 0.0537, 0.9886],
        [0.6316, 0.8768, 0.6479, 0.9245, 0.0554, 0.0537, 0.9883],
        [0.8117, 0.8764, 0.8278, 0.9242, 0.0532, 0.0537, 0.988],
      ],
    ),
  },
};

/** The light of each kind of post: its colour in red, green and blue, and how many times as strong as the lamp was drawn. */
export const lights = {
  product: { color: [242, 156, 60], strength: 1.7 },
  making: { color: [255, 226, 180], strength: 1.05 },
  useful: { color: [120, 205, 214], strength: 1.45 },
  event: { color: [255, 104, 71], strength: 1.9 },
} as const;

/**
 * How much of the house's picture the wide still shows, in shares of its
 * width. The sky goes on past both edges, mirrored.
 */
export const stillReach = { from: -0.46, to: 1.2 } as const;

const still = (name: string): Readonly<Record<View, Picture>> => ({
  wide: picture(name, 2361, 800),
  phone: picture(`${name}-phone`, 1000, 1240),
});
/** The house as the live picture starts: the launch month, every lamp out, the report. */
export const stillPictures = {
  stage: still("stage"),
  night: still("night"),
  report: still("report"),
} as const;

/** The half moon in the light of each kind, side by side, in the order of `lights`. */
export const panesPicture = { ...picture("panes", 624, 78), cells: 4 } as const;

/** One window from near, on nothing. The post stands behind its opening. */
export const closePictures = {
  window: {
    ...layer("close", 900, 1250),
    opening: [0.2667, 0.484, 0.4667, 0.42] as Area,
    moon: [0.1944, 0.132, 0.6111, 0.22] as Area,
  },
  /** The light of its lamp, grey, already bent for the eye. */
  glow: layer("close-glow", 900, 1250),
  shutters: {
    start: layer("shutter-start", 240, 600),
    end: layer("shutter-end", 240, 600),
  },
} as const;

/** A post's picture. `focus` stays in view when it is cut to another shape. */
export interface PostPicture extends Picture {
  focus: Spot;
  /** An empty part, where words can stand. */
  calm?: Area;
}
const post = (name: string, focus: Spot, calm?: Area): PostPicture => ({
  ...picture(`post-${name}`, 720, 900),
  focus,
  ...(calm && { calm }),
});

export const postNames = [
  "box",
  "almonds",
  "tray",
  "tea",
  "pot",
  "coffee",
  "lantern",
  "gifts",
  "cut",
  "scale",
  "jar",
  "table",
] as const;
export type PostName = (typeof postNames)[number];

export const postPictures: Readonly<Record<PostName, PostPicture>> = {
  box: post("box", [0.5, 0.6], [0.04, 0.02, 0.92, 0.18]),
  almonds: post("almonds", [0.42, 0.5]),
  tray: post("tray", [0.55, 0.42], [0.04, 0.83, 0.92, 0.15]),
  tea: post("tea", [0.42, 0.56]),
  pot: post("pot", [0.5, 0.52]),
  coffee: post("coffee", [0.5, 0.5]),
  lantern: post("lantern", [0.36, 0.52]),
  gifts: post("gifts", [0.52, 0.55]),
  cut: post("cut", [0.45, 0.62], [0.04, 0.03, 0.92, 0.24]),
  scale: post("scale", [0.5, 0.5]),
  jar: post("jar", [0.34, 0.58]),
  table: post("table", [0.5, 0.5]),
};

/** All twelve, small and square, side by side in the order of `postNames`. */
export const thumbsPicture = {
  ...picture("thumbs", 1152, 96),
  cells: postNames.length,
} as const;

/** The plaster band of the house. It repeats from side to side. */
export const friezePicture = picture("frieze", 1200, 90);

/** The letter boxes: we reply, your team replies, we hide it. */
export const boxNames = ["us", "you", "hide"] as const;
export type BoxName = (typeof boxNames)[number];

export interface LetterBoxes extends Picture {
  /** The same picture with only the light of one box, to add to the first. */
  lit: Readonly<Record<BoxName, PictureFile>>;
  boxes: Readonly<Record<BoxName, { box: Area; slot: Area }>>;
}
const letterBoxes = (
  name: string,
  width: number,
  height: number,
  boxes: LetterBoxes["boxes"],
): LetterBoxes => ({
  ...picture(name, width, height),
  lit: {
    us: layer(`${name}-lit-us`, width, height),
    you: layer(`${name}-lit-you`, width, height),
    hide: layer(`${name}-lit-hide`, width, height),
  },
  boxes,
});
export const boxPictures: Readonly<Record<View, LetterBoxes>> = {
  wide: letterBoxes("boxes", 1600, 520, {
    us: {
      box: [0.1169, 0.1923, 0.1931, 0.5538],
      slot: [0.1537, 0.3135, 0.1181, 0.0788],
    },
    you: {
      box: [0.4037, 0.1923, 0.1931, 0.5538],
      slot: [0.4406, 0.3135, 0.1181, 0.0788],
    },
    hide: {
      box: [0.6913, 0.1923, 0.1931, 0.5538],
      slot: [0.7281, 0.3135, 0.1181, 0.0788],
    },
  }),
  phone: letterBoxes("boxes-s", 780, 300, {
    us: {
      box: [0.0256, 0.1067, 0.2936, 0.7133],
      slot: [0.0795, 0.2467, 0.1846, 0.12],
    },
    you: {
      box: [0.3538, 0.1067, 0.2936, 0.7133],
      slot: [0.409, 0.2467, 0.1846, 0.12],
    },
    hide: {
      box: [0.6808, 0.1067, 0.2936, 0.7133],
      slot: [0.7385, 0.2467, 0.1846, 0.12],
    },
  }),
};

/** The house cut open, a floor for each step of the work. */
export const stairPicture = {
  ...picture("stair", 520, 1300),
  /** The same picture with only the lamp of one floor, from the lowest floor up. */
  lit: [1, 2, 3, 4, 5, 6].map((n) => layer(`stair-${n}`, 520, 1300)),
  floors: [
    [0.1308, 0.8285, 0.7442, 0.1392],
    [0.1308, 0.6785, 0.7442, 0.1385],
    [0.1308, 0.5292, 0.7442, 0.1346],
    [0.1308, 0.38, 0.7442, 0.1385],
    [0.1308, 0.23, 0.7442, 0.14],
    [0.1308, 0.0792, 0.7442, 0.1408],
  ] as readonly Area[],
} as const;

/** The wax of an approved post. */
export const sealPicture = picture("seal", 360, 360);

const KB = 1024;
export const pictureBudgets = {
  still: { wide: 64 * KB, phone: 96 * KB },
  /** The dusk and the four groups of lamps together. */
  live: { wide: 300 * KB, phone: 190 * KB },
  thumbs: 44 * KB,
  /** The near window, its light and its shutters together. */
  close: 110 * KB,
  post: 64 * KB,
  /** The letter boxes and their three lights together. */
  boxes: { wide: 72 * KB, phone: 40 * KB },
  /** The cut open house and its six lamps together. */
  stair: 96 * KB,
  /** The band, the seal and the panes, each. */
  small: 20 * KB,
} as const;
