// The list of rendered pieces (spec 0021). The studio, the export and the
// tests all read this one list. How to add a piece: art/README.md.

/** Master sizes by layer, in pixels. */
export const layers = {
  hero: { width: 1920, height: 1440 },
  scene: { width: 1920, height: 1440 },
  state: { width: 1280, height: 960 },
};

const KB = 1024;
/** The most a shipped picture may weigh, by format and width (AC-5). */
export const budgets = {
  avif: { 480: 25 * KB, 960: 60 * KB, 1440: 130 * KB },
  webp: { 960: 110 * KB },
};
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
 * @property {string} name The scene file, art/scenes/<name>.glsl.
 * @property {keyof typeof layers} layer
 * @property {"built" | "seen"} world
 * @property {{ dark: number, light: number }} samples Light samples a pixel: 64, 128 or 256.
 * @property {{ dark: number, light: number }} exposure
 * @property {boolean} [moving] An emblem: it has a second picture holding only its moving
 *   light (AC-R12), and a copy for the share images (AC-R14).
 * @property {boolean} [draft] Draws in the studio, but is not exported or tested yet.
 */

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
    draft: true,
  },
  {
    name: "store",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "design",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "agent",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "system",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "integration",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "seo",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "hosting",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "support",
    layer: "scene",
    world: "built",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "identity",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "film",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "motion",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "social",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "ads",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
  {
    name: "writing",
    layer: "scene",
    world: "seen",
    samples: { dark: 128, light: 128 },
    exposure: { dark: 1, light: 1 },
    draft: true,
  },
];

/** The pieces the site ships: everything but the drafts. */
export const shippedPieces = pieces.filter((piece) => !piece.draft);

/**
 * Service glyphs whose scene is still the old drawing (spec 0021, migration).
 * Take a name out when its piece ships. When the list is empty, delete it.
 */
export const waitingGlyphs = [
  "mobile",
  "store",
  "design",
  "agent",
  "system",
  "integration",
  "seo",
  "hosting",
  "support",
  "identity",
  "film",
  "motion",
  "social",
  "ads",
  "writing",
];
