// The list of rendered pieces (spec 0021). The studio, the export and the
// tests all read this one list. How to add a piece: art/README.md.

import { houseDefines } from "./house-layout.mjs";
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
import { roomDefines } from "./room-layout.mjs";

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
  // The Brand identity page: its room, its window of six panes and its glass.
  roomWide: { width: 1600, height: 900 },
  roomPhone: { width: 1000, height: 1000 },
  fanWindow: { width: 1350, height: 795 },
  glassRow: { width: 1920, height: 480 },
  // The Photography and video page: its rooftop, the shots of its advert, the
  // city behind both, and the plan, the lamp and the gate beside its steps.
  rooftop: { width: 1200, height: 675 },
  shot: { width: 1280, height: 720 },
  city: { width: 2100, height: 950 },
  lightPlan: { width: 1350, height: 1350 },
  filmLamp: { width: 660, height: 660 },
  filmGate: { width: 1050, height: 1400 },
  // The Social media page: its house for two cameras, one window from near, the
  // posts of its shop, its letter boxes, the cut open house and the seal.
  houseWide: { width: 1920, height: 1080 },
  housePhone: { width: 1000, height: 1240 },
  nearWindow: { width: 1080, height: 1500 },
  nearShutter: { width: 420, height: 1050 },
  frieze: { width: 2400, height: 180 },
  shopPost: { width: 960, height: 1200 },
  letterboxesWide: { width: 1600, height: 520 },
  letterboxesPhone: { width: 780, height: 300 },
  stair: { width: 520, height: 1300 },
  seal: { width: 720, height: 720 },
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

/** @typedef {"colors" | "milk" | "base" | "tint" | "three" | "fourth" | "cover"} LightPart */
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
 * @property {string} [tracer] A tracer of its own, art/studio/lib/<tracer>.glsl, for a
 *   scene that fills its whole frame. It brings its own lamps, so `world` changes nothing.
 * @property {Record<string, string>} [textures] Pictures of numbers the scene reads: the
 *   name of its `sampler2D`, and which data (art/data.mjs).
 * @property {{ gain: number, parts: readonly LightPart[] }} [light] Saves light layers and
 *   no finished picture (art/README.md, Light layers). The first part has the piece's name.
 * @property {"light" | "all"} [floats] Also saves the light as numbers, for art/film/.
 *   "all" adds the colour, the direction and the depth of every surface.
 * @property {{ themes: readonly ("dark" | "light")[], stages: number, steps: number, run: number, box: readonly number[] }} [film]
 *   The piece can also be drawn while it is made, from a scene of its own,
 *   art/scenes/stages/<name>.glsl (art/README.md, A thing that takes shape). `steps`: frames
 *   from one stage to the next. `run`: frames of a loop after the last stage, or 0. `box`:
 *   where the finished thing stands (x, y, width, height), in parts of the picture.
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

/**
 * The Brand identity page. Its room is drawn light by light: the room without
 * the sun, then the sun through each window, so the page can colour the glass.
 */
const roomPieces = /** @type {const} */ ([
  { view: "wide", layer: "roomWide" },
  { view: "phone", layer: "roomPhone" },
]).flatMap(({ view, layer }) =>
  /** @type {const} */ (["base", "flower", "branch", "lattice"]).map((part) => {
    const base = part === "base";
    return {
      name: `room-${view}-${part}`,
      scene: "room",
      layer,
      world: /** @type {const} */ ("seen"),
      tracer: "trace-room",
      // Without the sun the glass is only a pale grey: any window will do.
      textures: { panes: `window-${base ? "branch" : part}` },
      light: base
        ? /** @type {const} */ ({ gain: 0.5, parts: ["base", "tint"] })
        : /** @type {const} */ ({ gain: 5, parts: ["colors", "milk"] }),
      defines: { ...roomDefines(view), ...(base ? { BASE: "1" } : {}) },
      samples: { dark: 160, light: 160 },
      exposure: { dark: 1, light: 1 },
      draft: true,
    };
  }),
);
const cutOutPiece = (
  /** @type {string} */ name,
  /** @type {keyof typeof layers} */ layer,
) => {
  const piece = benchPiece(name, name, 1, layer, {});
  return [piece, benchBlack(piece)];
};
/** @type {readonly Piece[]} */
const identityPage = [
  ...roomPieces,
  ...cutOutPiece("glass-row", "glassRow"),
  ...cutOutPiece("fan-window", "fanWindow"),
  // Only the light of one pane, from the left.
  ...[1, 2, 3, 4, 5, 6].map((n) =>
    benchPiece(`fan-window-${n}`, "fan-window", n + 1, "fanWindow", {}),
  ),
];

/** The nine places of the film lamp on its rail, in degrees. 0 is behind the glass. */
const lampStops = [-145, -105, -70, -35, 0, 35, 70, 105, 145];
const rooftopPiece = (
  /** @type {string} */ name,
  /** @type {Partial<Piece> & Pick<Piece, "scene" | "layer" | "defines">} */ rest,
) =>
  /** @type {Piece} */ ({
    name,
    world: "seen",
    tracer: "trace-rooftop",
    floats: "light",
    samples: { dark: 160, light: 160 },
    exposure: { dark: 1, light: 1 },
    draft: true,
    ...rest,
  });
const ledgeData = { stone: "stone", curves: "curves" };

/** The rooftop through one lens: the dusk alone, then the lamp at every place. */
const lensPieces = /** @type {const} */ ([
  { lens: "24", opening: ".045" },
  { lens: "50", opening: ".125" },
  { lens: "100", opening: ".250" },
]).flatMap(({ lens, opening }) => {
  const defines = { LENS: lens, APERTURE: opening };
  return [
    rooftopPiece(`rooftop-${lens}-base`, {
      scene: "rooftop",
      layer: "rooftop",
      defines: { ...defines, FILM_LAMP: "0" },
      textures: { ...ledgeData, city: `city-${lens}` },
    }),
    ...lampStops.map((degrees, i) =>
      rooftopPiece(`rooftop-${lens}-lamp-${i + 1}`, {
        scene: "rooftop",
        layer: "rooftop",
        defines: { ...defines, FILM_LAMP: "1", LAMP_DEG: `(${degrees})` },
        textures: ledgeData,
      }),
    ),
  ];
});

/** The shots of the ledge: the dusk alone, then each lamp (degrees, distance, height). */
const shotPieces = [
  {
    shot: "2",
    opening: ".20",
    shift: "vec2(-.30, .0)",
    city: "city-50",
    lamps: [
      [14, 15, 5],
      [-78, 14, 5],
    ],
  },
  {
    shot: "3",
    opening: ".22",
    shift: "vec2(.20, .0)",
    city: "city-100",
    lamps: [
      [24, 15, 6],
      [-60, 15, 6],
    ],
  },
  {
    shot: "4",
    opening: ".10",
    shift: "vec2(0.)",
    city: "city-100",
    lamps: [[52, 15, 6.2]],
  },
].flatMap(({ shot, opening, shift, city, lamps }) => {
  const defines = { SHOT: shot, APERTURE: opening, PLATE_SHIFT: shift };
  return [
    rooftopPiece(`shot-${shot}-dusk`, {
      scene: "rooftop-shots",
      layer: "shot",
      defines: { ...defines, FILM_LAMP: "0" },
      textures: { ...ledgeData, city },
      floats: "all",
    }),
    ...lamps.map(([degrees, far, up], i) =>
      rooftopPiece(`shot-${shot}-lamp-${i + 1}`, {
        scene: "rooftop-shots",
        layer: "shot",
        defines: {
          ...defines,
          FILM_LAMP: "1",
          LAMP_DEG: `(${degrees})`,
          LAMP_FAR: `float(${far})`,
          LAMP_UP: `float(${up})`,
        },
        textures: ledgeData,
      }),
    ),
  ];
});

const cityPiece = (
  /** @type {string} */ name,
  /** @type {number} */ variant,
  /** @type {string} */ lit,
  /** @type {Partial<Piece>} */ rest = {},
) =>
  rooftopPiece(name, {
    scene: "city",
    variant,
    layer: "shot",
    tracer: "trace-city",
    defines: { LIT: lit },
    samples: { dark: 192, light: 192 },
    ...rest,
  });

/** @type {readonly Piece[]} */
const filmPage = [
  // `LIT` is how many of the windows are lit. The first shot is drawn twice.
  cityPiece("city", 1, ".34", {
    layer: "city",
    samples: { dark: 128, light: 128 },
  }),
  cityPiece("shot-1", 2, ".30", { floats: "all" }),
  cityPiece("shot-1b", 3, ".72"),
  ...lensPieces,
  ...shotPieces,
  ...cutOutPiece("light-plan", "lightPlan"),
  ...cutOutPiece("film-lamp", "filmLamp"),
  ...cutOutPiece("film-gate", "filmGate"),
];

/**
 * The Social media page: scenes with tracers of their own. Its house and the
 * near window are light layers (art/README.md), drawn at dusk and then again
 * with only the lamps behind the windows.
 */
const socialPiece = (
  /** @type {string} */ name,
  /** @type {Partial<Piece> & Pick<Piece, "layer" | "tracer">} */ rest,
) =>
  /** @type {Piece} */ ({
    name,
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
    ...rest,
  });

const housePieces = /** @type {const} */ ([
  { view: "wide", layer: "houseWide" },
  { view: "phone", layer: "housePhone" },
]).flatMap(({ view, layer }) => {
  const house = /** @type {const} */ ({
    scene: "house",
    layer,
    tracer: "trace-house",
  });
  return [
    socialPiece(`house-${view}-base`, {
      ...house,
      light: { gain: 0.25, parts: ["base"] },
      defines: houseDefines(view),
    }),
    // The windows in four groups, so two that touch are never in one.
    socialPiece(`house-${view}-lamps`, {
      ...house,
      light: { gain: 3.2, parts: ["three", "fourth"] },
      defines: { ...houseDefines(view), LAMPS: "1" },
    }),
  ];
});

const windowFrame = "vec4(-1.8, -2.5, 3.6, 5.)";
const shutterFrame = "vec4(-.42, -1.05, .84, 2.1)";
/** One window from near, its two shutters, and the plaster band. */
const closePieces = /** @type {const} */ ([
  { name: "close-window", kind: 1, layer: "nearWindow", frame: windowFrame },
  {
    name: "close-lamps",
    kind: 1,
    layer: "nearWindow",
    frame: windowFrame,
    lamps: true,
  },
  { name: "close-start", kind: 2, layer: "nearShutter", frame: shutterFrame },
  { name: "close-end", kind: 3, layer: "nearShutter", frame: shutterFrame },
  {
    name: "close-frieze",
    kind: 4,
    layer: "frieze",
    frame: "vec4(-3.3333, -.25, 6.6667, .5)",
  },
]).map(({ name, kind, layer, frame, ...rest }) => {
  const lamps = "lamps" in rest;
  return socialPiece(name, {
    scene: "close",
    layer,
    tracer: "trace-close",
    light: { gain: 1.2, parts: [lamps ? "three" : "base", "cover"] },
    defines: {
      KIND: String(kind),
      FRAME: frame,
      LEAF_AT: "vec2(.42, 1.05)",
      ...(lamps ? { LAMPS: "1" } : {}),
    },
    samples: { dark: 192, light: 192 },
  });
});

const tablePiece = (
  /** @type {string} */ name,
  /** @type {Partial<Piece> & Pick<Piece, "layer">} */ rest,
) => socialPiece(name, { tracer: "trace-table", ...rest });
const stone = { stone: "stone" };

/** The pictures of the shop's posts. Some hold a pile that art/piles/ let fall. */
const postPieces = [
  { name: "box" },
  { name: "almonds", pile: "almonds" },
  { name: "tray" },
  { name: "tea" },
  { name: "pot" },
  { name: "coffee", pile: "dates" },
  { name: "lantern" },
  { name: "gifts" },
  { name: "cut" },
  { name: "scale", pile: "pan" },
  { name: "jar", pile: "jar" },
  { name: "table" },
].map(({ name, pile }) =>
  tablePiece(`shop-${name}`, {
    layer: "shopPost",
    textures: { ...stone, ...(pile ? { pile } : {}) },
  }),
);

/** The letter boxes under their one lamp, then only the light in the middle one. */
const letterboxPieces = /** @type {const} */ ([
  {
    view: "wide",
    layer: "letterboxesWide",
    size: { WIDE_: "9.6", ASPECT: "(1600./520.)", PITCH: "2.75" },
  },
  {
    view: "phone",
    layer: "letterboxesPhone",
    size: { WIDE_: "6.3", ASPECT: "(780./300.)", PITCH: "2.06" },
  },
]).flatMap(({ view, layer, size }) =>
  ["", "-lit"].map((end, i) =>
    tablePiece(`letterboxes-${view}${end}`, {
      scene: "letterboxes",
      variant: i + 1,
      layer,
      textures: stone,
      defines: { ...size, MID_Y: "(-.10)" },
    }),
  ),
);

/** The cut open house: all lamps out, one lamp at a time, and its outline. */
const stairPieces = [
  { name: "stair", variant: 1 },
  ...[1, 2, 3, 4, 5, 6].map((n) => ({ name: `stair-${n}`, variant: 10 + n })),
  { name: "stair-outline", variant: 101 },
].map(({ name, variant }) =>
  tablePiece(name, {
    scene: "stair",
    variant,
    layer: "stair",
    textures: stone,
  }),
);
const sealPieces = [
  { name: "seal", variant: 1 },
  { name: "seal-outline", variant: 101 },
].map(({ name, variant }) =>
  tablePiece(name, { scene: "seal", variant, layer: "seal" }),
);

/** @type {readonly Piece[]} */
const socialPage = [
  ...housePieces,
  ...closePieces,
  ...postPieces,
  ...letterboxPieces,
  ...stairPieces,
  ...sealPieces,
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
    film: {
      themes,
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.12, 0.08, 0.71, 0.87],
    },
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
    film: {
      themes,
      stages: 5,
      steps: 8,
      run: 8,
      box: [0.105, 0.108, 0.752, 0.832],
    },
  },
  {
    name: "seo",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    film: {
      themes,
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.158, 0.057, 0.702, 0.875],
    },
  },
  {
    name: "hosting",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    film: {
      themes,
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.108, 0.08, 0.777, 0.838],
    },
  },
  {
    name: "support",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    film: {
      themes,
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.162, 0.08, 0.71, 0.826],
    },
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
    film: {
      themes: ["dark"],
      stages: 5,
      steps: 8,
      run: 8,
      box: [0.144, 0.143, 0.72, 0.782],
    },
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
    film: {
      themes: ["dark"],
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.165, 0.06, 0.675, 0.845],
    },
  },
  {
    name: "writing",
    layer: "scene",
    world: "seen",
    samples: { dark: 256, light: 256 },
    exposure: { dark: 1, light: 1 },
    film: {
      themes: ["dark"],
      stages: 5,
      steps: 8,
      run: 0,
      box: [0.11, 0.09, 0.833, 0.857],
    },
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
  ...identityPage,
  ...filmPage,
  ...socialPage,
];

/** The pieces the site ships: everything but the drafts. */
export const shippedPieces = pieces.filter((piece) => !piece.draft);
