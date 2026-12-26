// The list of rendered pieces (spec 0021). The studio, the export and the
// tests all read this one list. How to add a piece: art/README.md.

/** Master sizes by layer, in pixels. `state` is for all small art. */
export const layers = {
  hero: { width: 1920, height: 1440 },
  scene: { width: 1920, height: 1440 },
  state: { width: 1280, height: 960 },
  turn: { width: 600, height: 600 },
  front: { width: 1200, height: 1200 },
  tile: { width: 1000, height: 1000 },
  cut: { width: 1000, height: 1000 },
  yard: { width: 1920, height: 1440 },
  phone: { width: 1100, height: 2200 },
  part: { width: 700, height: 700 },
};

const KB = 1024;
/** The most a shipped picture may weigh, by format and width (AC-5). */
export const budgets = {
  avif: { 480: 25 * KB, 960: 60 * KB, 1440: 130 * KB },
  webp: { 960: 110 * KB },
};
/** The AVIF widths a layer ships: never wider than its master. */
export const avifWidths = (/** @type {keyof typeof layers} */ layer) =>
  Object.keys(budgets.avif)
    .map(Number)
    .filter((width) => width <= layers[layer].width);
/** The most an emblem's moving light may weigh, at 960 wide (AC-R12). */
export const movingBudget = 40 * KB;
/** The share images' copy of an emblem (AC-R14). */
export const shareSize = { width: 1200, height: 630 };

export const themes = /** @type {const} */ (["dark", "light"]);

/**
 * Raise a number here only when a change under art/studio/lib/ is meant to
 * change how finished pieces look. It marks every piece of that world as out
 * of date, so all of them must be rendered again. For a new helper, a speed up
 * or a fix no finished piece shows, leave it.
 */
export const look = { shared: 1, built: 1, seen: 1 };

/**
 * @typedef {object} Piece
 * @property {string} name The scene file, art/scenes/<name>.glsl, unless `scene` names another.
 * @property {string} [scene] The scene file a set of pieces shares.
 * @property {number} [variant] Which one of that set this is, from 1: `VARIANT` in the scene.
 * @property {keyof typeof layers} layer
 * @property {"built" | "seen"} world
 * @property {{ dark: number, light: number }} samples Light samples a pixel: 64, 128 or 256.
 * @property {{ dark: number, light: number }} exposure
 * @property {boolean} [moving] An emblem: it has a second picture holding only its moving
 *   light (AC-R12), and a copy for the share images (AC-R14).
 * @property {boolean} [draft] Draws in the studio, but is not exported or tested yet.
 */

/** How many stages a door's process art has (AC-R8). */
export const processStages = 6;

/** @type {readonly Piece[]} */
const builtProcess = Array.from({ length: processStages }, (_, i) => ({
  name: `built-process-${i + 1}`,
  scene: "built-process",
  variant: i + 1,
  layer: "state",
  world: "built",
  samples: { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
}));

/** The Seen set, and the picture for a page that is not there (AC-R11). */
/** @type {readonly Piece[]} */
const seenProcess = [
  ...Array.from({ length: processStages }, (_, i) => `seen-process-${i + 1}`),
  "not-found",
].map((name, i) => ({
  name,
  scene: "seen-process",
  variant: i + 1,
  layer: "state",
  world: "seen",
  samples: { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
}));

/** The blocks behind the shared numbers (AC-R9). */
/** @type {readonly Piece[]} */
const numberBlocks = ["built", "seen", "neutral"].map((name, i) => ({
  name: `number-${name}`,
  scene: "number",
  variant: i + 1,
  layer: "state",
  world: "built",
  samples: { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
}));

/** How many pictures one turn of the V is drawn in, from the front to 44 degrees. */
export const turnSteps = 22;
/** The first `VARIANT` of each reading direction's turn (scenes/turn.glsl). */
export const turnFrom = /** @type {const} */ ({ en: 1, ar: 31 });
/** Added to a `VARIANT`, it draws the same shapes in black. */
export const turnBlack = 100;

/**
 * The V of the Web development page (spec 0023.1, AC-W4): its front, large,
 * and one turn for each reading direction, all with their black twins. Drafts
 * for good: scripts/art/web-page.mjs ships them, not the normal export. Only
 * the dark ones are used.
 */
/** @type {readonly Piece[]} */
const webPageV = [0, turnBlack].flatMap((black) => {
  const piece = (
    /** @type {"front" | "turn"} */ layer,
    /** @type {number} */ step,
  ) => ({
    name: `${layer}-${step + black}`,
    scene: "turn",
    variant: step + black,
    layer,
    world: /** @type {const} */ ("built"),
    // Black needs no light, only a clean edge.
    samples: black
      ? { dark: 24, light: 24 }
      : layer === "front"
        ? { dark: 192, light: 192 }
        : { dark: 96, light: 96 },
    exposure: { dark: 1.15, light: 1 },
    draft: true,
  });
  return [
    piece("front", turnFrom.en),
    ...Object.values(turnFrom).flatMap((from) =>
      Array.from({ length: turnSteps }, (_, i) => piece("turn", from + i)),
    ),
  ];
});

/** The sample roastery's table, and the same table in Ramadan (AC-W8). */
/** @type {readonly Piece[]} */
const webPageSample = [1, 2].map((variant) => ({
  name: `coffee-${variant}`,
  scene: "coffee",
  variant,
  layer: "scene",
  world: "built",
  samples: { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
  draft: true,
}));

/**
 * A picture of the Online stores or the Mobile apps page (specs 0023.2 and
 * 0023.3). Drafts for good: scripts/art/store-page.mjs and apps-page.mjs ship
 * them, not the normal export.
 */
const pagePiece = (
  /** @type {string} */ name,
  /** @type {string} */ scene,
  /** @type {number} */ variant,
  /** @type {keyof typeof layers} */ layer,
) => ({
  name,
  scene,
  variant,
  layer,
  world: /** @type {const} */ ("built"),
  // A black twin needs no light, only a clean edge.
  samples: variant > 100 ? { dark: 24, light: 24 } : { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
  draft: true,
});

/** The sample shop's goods, the parcel, and the balance in parts. */
/** @type {readonly Piece[]} */
const storePage = [
  pagePiece("jar", "honey", 1, "tile"),
  pagePiece("comb", "honey", 2, "tile"),
  pagePiece("gift", "honey", 3, "tile"),
  pagePiece("jar-cut", "honey", 11, "cut"),
  pagePiece("jar-black", "honey", 111, "cut"),
  pagePiece("comb-cut", "honey", 12, "cut"),
  pagePiece("comb-black", "honey", 112, "cut"),
  pagePiece("gift-cut", "honey", 13, "cut"),
  pagePiece("gift-black", "honey", 113, "cut"),
  pagePiece("parcel-cut", "honey", 14, "cut"),
  pagePiece("parcel-black", "honey", 114, "cut"),
  ...["post", "beam", "pan", "weight-a", "weight-b"].flatMap((name, i) => [
    pagePiece(name, "scale", i + 1, "cut"),
    pagePiece(`${name}-black`, "scale", i + 101, "cut"),
  ]),
];

/** The service center by day and with no power, the phone, and its parts. */
/** @type {readonly Piece[]} */
const appsPage = [
  pagePiece("garage", "garage", 1, "yard"),
  pagePiece("garage-off", "garage", 2, "yard"),
  pagePiece("phone", "phone", 1, "phone"),
  pagePiece("phone-black", "phone", 101, "phone"),
  pagePiece("oil", "part", 1, "part"),
  pagePiece("tire", "part", 2, "part"),
  pagePiece("battery", "part", 3, "part"),
];

/** @type {readonly Piece[]} */
export const pieces = [
  {
    name: "web",
    layer: "scene",
    world: "built",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "built-emblem",
    layer: "hero",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    moving: true,
  },
  {
    name: "seen-emblem",
    layer: "hero",
    world: "seen",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
    moving: true,
  },
  {
    name: "mobile",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "store",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "design",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "agent",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "system",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "integration",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "seo",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "hosting",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "support",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "identity",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "film",
    layer: "scene",
    world: "seen",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "motion",
    layer: "scene",
    world: "seen",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "social",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "ads",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "writing",
    layer: "scene",
    world: "seen",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
  },
  ...builtProcess,
  ...seenProcess,
  ...numberBlocks,
  {
    name: "error",
    layer: "state",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  {
    name: "empty",
    layer: "state",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
  },
  ...webPageV,
  ...webPageSample,
  ...storePage,
  ...appsPage,
];

/** The pieces the site ships: everything but the drafts. */
export const shippedPieces = pieces.filter((piece) => !piece.draft);
