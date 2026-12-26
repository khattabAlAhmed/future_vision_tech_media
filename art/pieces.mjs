// The list of rendered pieces (spec 0021). The studio, the export and the
// tests all read this one list. How to add a piece: art/README.md.

import {
  boxes,
  buttonParts,
  machineDefines,
  partDefines,
  parts,
  plateDefines,
  plateFrames,
  slat,
  tall,
  wide,
} from "./machine-layout.mjs";

/** A layer as tall as the thing it shows. */
const layerOf = (
  /** @type {number} */ width,
  /** @type {{ w: number, h: number }} */ { w, h },
) => ({ width, height: Math.round((width * h) / w) });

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
  // The AI agents page: its desk, its switchboard and its hanging lamps.
  lampBase: { width: 900, height: 900 },
  lampArm: { width: 2000, height: 400 },
  lampHead: { width: 1000, height: 800 },
  paper: { width: 1280, height: 1080 },
  printer: { width: 1260, height: 525 },
  tray: { width: 1280, height: 960 },
  bell: { width: 700, height: 700 },
  jack: { width: 600, height: 720 },
  plug: { width: 1260, height: 360 },
  pendant: { width: 1000, height: 1200 },
  // The Custom systems page: its machine, the parts that drop into it, and
  // the instruments round it.
  machine: layerOf(1920, wide),
  machineTall: layerOf(1000, tall),
  plate: layerOf(1280, boxes.plate),
  plateTall: layerOf(840, boxes.plateTall),
  strip: layerOf(1920, boxes.strip),
  stripTall: layerOf(1200, boxes.stripTall),
  shutter: layerOf(1280, parts.shutter),
  foot: layerOf(1280, parts.foot),
  lock: layerOf(720, parts.lock),
  key: layerOf(480, parts.key),
  button: layerOf(720, parts.button),
  slot: layerOf(1280, parts.slot),
  roller: layerOf(1920, parts.roller),
  dial: layerOf(1200, parts.dial),
  needle: layerOf(480, parts.needle),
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
export const look = { shared: 1, built: 1, seen: 1, bench: 1 };

/**
 * @typedef {object} Piece
 * @property {string} name The scene file, art/scenes/<name>.glsl, unless `scene` names another.
 * @property {string} [scene] The scene file a set of pieces shares.
 * @property {number} [variant] Which one of that set this is, from 1: `VARIANT` in the scene.
 * @property {keyof typeof layers} layer
 * @property {Record<string, string>} [defines] Sizes the scene reads as `#define` lines.
 * @property {"built" | "seen" | "bench"} world `bench` is a photographer's table: things
 *   seen from exactly in front, to be cut out.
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
 * A picture of the Online stores, the Mobile apps or the AI agents page (specs
 * 0023.2 to 0023.4). Drafts for good: store-page.mjs, apps-page.mjs and
 * agents-page.mjs under scripts/art/ ship them, not the normal export.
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

/**
 * The desk under the lamp, the switchboard and the hanging lamps. A black twin
 * serves every piece of the same shape.
 */
/** @type {readonly Piece[]} */
const agentsPage = [
  ...[
    pagePiece("lamp-base", "desk", 1, "lampBase"),
    pagePiece("lamp-arm", "desk", 2, "lampArm"),
    pagePiece("lamp-forearm", "desk", 3, "lampArm"),
    pagePiece("lamp-head", "desk", 4, "lampHead"),
    pagePiece("doc-delivery", "desk", 6, "paper"),
    pagePiece("doc-returns", "desk", 7, "paper"),
    pagePiece("doc-warranty", "desk", 8, "paper"),
    pagePiece("doc-branches", "desk", 9, "paper"),
    pagePiece("doc-rules", "desk", 10, "paper"),
    pagePiece("doc-orders", "desk", 11, "paper"),
    pagePiece("tape", "desk", 12, "printer"),
    pagePiece("tray", "desk", 13, "tray"),
    pagePiece("bell", "desk", 14, "bell"),
    pagePiece("jack", "board", 1, "jack"),
    pagePiece("plug", "board", 3, "plug"),
    pagePiece("pendant-on", "pendant", 1, "pendant"),
  ].flatMap((piece) => [
    piece,
    {
      ...pagePiece(
        `${piece.name}-black`,
        piece.scene,
        piece.variant + 100,
        piece.layer,
      ),
      samples: { dark: 48, light: 48 },
    },
  ]),
  pagePiece("lamp-head-off", "desk", 5, "lampHead"),
  pagePiece("jack-lit", "board", 2, "jack"),
  pagePiece("pendant-off", "pendant", 2, "pendant"),
];

/** The colours of the machine's parts, in the order of scenes/plate.glsl. */
export const plateColors = /** @type {const} */ ([
  "turquoise",
  "amber",
  "coral",
  "cream",
  "teal",
  "ink",
]);

/**
 * A picture of the Custom systems page (spec 0023.5). Drafts for good:
 * scripts/art/systems-page.mjs ships them.
 */
const benchPiece = (
  /** @type {string} */ name,
  /** @type {string} */ scene,
  /** @type {number} */ variant,
  /** @type {keyof typeof layers} */ layer,
  /** @type {Record<string, string>} */ defines,
) => ({
  name,
  scene,
  variant,
  layer,
  world: /** @type {const} */ ("bench"),
  defines,
  samples:
    variant > 200
      ? { dark: 64, light: 64 }
      : variant > 100
        ? { dark: 24, light: 24 }
        : { dark: 128, light: 128 },
  exposure: { dark: 1, light: 1 },
  draft: true,
});
/** Its black twin, for how solid each pixel is. */
const benchBlack = (
  /** @type {ReturnType<typeof benchPiece>} */ piece,
  name = `${piece.name}-black`,
) =>
  benchPiece(
    name,
    piece.scene,
    piece.variant + 100,
    piece.layer,
    piece.defines,
  );
/** The same on a white board, for the shadow it throws. */
const benchBoard = (/** @type {ReturnType<typeof benchPiece>} */ piece) =>
  benchPiece(
    `${piece.name}-board`,
    piece.scene,
    piece.variant + 200,
    piece.layer,
    piece.defines,
  );

const consoleDefines = (/** @type {keyof typeof parts} */ name) => ({
  ...partDefines(parts[name]),
  SLAT: String(slat.pitch),
});

/** @type {readonly Piece[]} */
const systemsPage = (() => {
  const plates = plateColors.flatMap((color, i) => [
    benchPiece(
      `plate-${color}`,
      "plate",
      i + 1,
      "plate",
      plateDefines(boxes.plate, plateFrames.plate),
    ),
    benchPiece(
      `plate-tall-${color}`,
      "plate",
      i + 1,
      "plateTall",
      plateDefines(boxes.plateTall, plateFrames.plateTall),
    ),
  ]);
  const free = [
    benchPiece("machine", "machine", 1, "machine", {
      ...machineDefines(wide),
      BAY_R: ".28",
    }),
    benchPiece("machine-tall", "machine", 2, "machineTall", {
      ...machineDefines(tall),
      BAY_R: ".26",
    }),
    benchPiece(
      "plate-strip",
      "plate",
      6,
      "strip",
      plateDefines(boxes.strip, plateFrames.strip),
    ),
    benchPiece(
      "plate-tall-strip",
      "plate",
      6,
      "stripTall",
      plateDefines(boxes.stripTall, plateFrames.stripTall),
    ),
    benchPiece("shutter-foot", "console", 2, "foot", consoleDefines("foot")),
    benchPiece("roller", "roller", 1, "roller", partDefines(parts.roller)),
    benchPiece("dial", "dial", 1, "dial", partDefines(parts.dial)),
  ];
  const standing = [
    benchPiece("lock", "console", 3, "lock", consoleDefines("lock")),
    benchPiece("key", "console", 4, "key", consoleDefines("key")),
    ...buttonParts.map((name, i) =>
      benchPiece(name, "console", 5 + i, "button", consoleDefines("button")),
    ),
    benchPiece("slot", "console", 7, "slot", consoleDefines("slot")),
    benchPiece("needle", "dial", 2, "needle", partDefines(parts.needle)),
  ];
  return [
    benchPiece("shutter", "console", 1, "shutter", consoleDefines("shutter")),
    ...plates,
    // The six colours have one shape.
    ...plates
      .slice(0, 2)
      .map((plate) =>
        benchBlack(plate, plate.name.replace("turquoise", "black")),
      ),
    ...[...free, ...standing].flatMap((piece) => [piece, benchBlack(piece)]),
    ...standing.map(benchBoard),
  ];
})();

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
  ...agentsPage,
  ...systemsPage,
];

/** The pieces the site ships: everything but the drafts. */
export const shippedPieces = pieces.filter((piece) => !piece.draft);
