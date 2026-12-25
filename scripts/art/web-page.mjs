// Makes the pictures of the Web development page (spec 0023.1, AC-W4, AC-W8,
// AC-W16) from finished masters: `npm run art:web`, or `npm run art:web --
// turn` for the ones whose name holds that word.
//
// The V is drawn twice, in its colours and in black on the same ground. The
// black one says how solid each pixel is, so the V stands on nothing. Out of
// these come the front picture, its shadow and one sheet of the turn for each
// reading direction. The sample roastery's pictures are only made smaller.
// Sizes, names and weights are in pictures.ts. A picture whose master is not
// on this machine keeps the file it already has.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import {
  layers,
  pieces,
  turnBlack,
  turnFrom,
  turnSteps,
} from "../../art/pieces.mjs";
import { sourceHash } from "../../art/source.mjs";
import {
  frontPicture,
  pictureBudgets,
  samplePictures,
  shadowPicture,
  turnPictures,
  turnSheet,
} from "../../src/components/services/web-development/pictures.ts";
import { holdLock } from "./lock.mjs";

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const MASTERS = root("art/masters/");
const PUBLIC = root("public");
const OUT = root("public/art/web/");

/** The shadow is the V's own shape, softened, in the darkest ink. */
const SHADOW = { blur: 9, color: [0x04, 0x0d, 0x0e] };

class Stop extends Error {}

const encoders = {
  avif: (image, quality) => image.avif({ quality, effort: 6 }),
  webp: (image, quality) =>
    image.webp({ quality, alphaQuality: 90, effort: 6 }),
};
const range = { avif: [66, 46], webp: [90, 70] };
/** A whole sheet takes half a minute to write, so it starts near its limit. */
const sheetBest = 58;

/** Writes the best quality that fits the budget. */
async function write(target, pixels, channels, budget, start) {
  const { src, width, height } = target;
  const format = src.endsWith(".avif") ? "avif" : "webp";
  const [best, least] = range[format];
  let bytes = 0;
  for (let quality = start ?? best; quality >= least; quality -= 2) {
    const image = sharp(pixels, { raw: { width, height, channels } });
    const file = await encoders[format](image, quality).toBuffer();
    bytes = file.length;
    if (bytes > budget) continue;
    writeFileSync(`${PUBLIC}${src}`, file);
    console.log(
      `  ${basename(src)}  ${(bytes / 1024).toFixed(1)} of ${budget / 1024} KB, quality ${quality}`,
    );
    return;
  }
  throw new Stop(
    `${basename(src)} is ${(bytes / 1024).toFixed(1)} KB, over its ${budget / 1024} KB budget`,
  );
}

/** A master's pixels, once it is known to be the scene as it is now. */
async function readMaster(name, theme = "dark") {
  const piece = pieces.find((each) => each.name === name);
  const file = `${MASTERS}${name}-${theme}`;
  const { source } = JSON.parse(readFileSync(`${file}.json`, "utf8"));
  if (source !== sourceHash(piece))
    throw new Stop(`${name} was drawn from an older scene. Render it again`);
  const { data, info } = await sharp(`${file}.png`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const size = layers[piece.layer];
  if (info.width !== size.width || info.height !== size.height)
    throw new Stop(`${name} is ${info.width} by ${info.height}, not a master`);
  return { data, ...size };
}

/** The V on nothing, `side` pixels wide. */
async function cutOut(name, blackName, side) {
  const { data, width, height } = await readMaster(name);
  const { data: black } = await readMaster(blackName);
  // The first pixel is bare ground.
  const ground = [black[0], black[1], black[2]];
  const full = ground[0] + ground[1] + ground[2];
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const at = i * 3;
    const rest = (black[at] + black[at + 1] + black[at + 2]) / full;
    // A little steeper than the drawing, so grain on the ground is gone and
    // the inside is quite solid.
    const solid = Math.min(1, Math.max(0, (1 - rest) * 1.06 - 0.03));
    if (solid <= 0.02) continue;
    for (let c = 0; c < 3; c++)
      pixels[i * 4 + c] = Math.min(
        255,
        Math.max(0, (data[at + c] - ground[c] * (1 - solid)) / solid),
      );
    pixels[i * 4 + 3] = Math.round(solid * 255);
  }
  return sharp(pixels, { raw: { width, height, channels: 4 } })
    .resize(side, side, { kernel: "lanczos3" })
    .raw()
    .toBuffer();
}

const front = `front-${turnFrom.en}`;
const frontBlack = `front-${turnFrom.en + turnBlack}`;

async function makeFront() {
  const pixels = await cutOut(front, frontBlack, frontPicture.avif.width);
  await write(frontPicture.avif, pixels, 4, pictureBudgets.front);
  await write(frontPicture.webp, pixels, 4, pictureBudgets.front);
}

async function makeShadow() {
  const { width, height } = shadowPicture.avif;
  const pixels = await cutOut(front, frontBlack, width);
  const { data, info } = await sharp(pixels, {
    raw: { width, height, channels: 4 },
  })
    .extractChannel(3)
    .blur(SHADOW.blur)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const shadow = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    shadow.set(SHADOW.color, i * 4);
    shadow[i * 4 + 3] = data[i * info.channels];
  }
  await write(shadowPicture.avif, shadow, 4, pictureBudgets.shadow);
  await write(shadowPicture.webp, shadow, 4, pictureBudgets.shadow);
}

const turnNames = (locale) =>
  Array.from({ length: turnSteps }, (_, i) => turnFrom[locale] + i);

async function makeTurn(locale) {
  const { columns, cell } = turnSheet;
  const target = turnPictures[locale];
  const board = Buffer.alloc(target.width * target.height * 4);
  const frames = await Promise.all(
    turnNames(locale).map((step) =>
      cutOut(`turn-${step}`, `turn-${step + turnBlack}`, cell),
    ),
  );
  frames.forEach((frame, i) => {
    const left = (i % columns) * cell;
    const top = Math.floor(i / columns) * cell;
    for (let row = 0; row < cell; row++)
      frame.copy(
        board,
        ((top + row) * target.width + left) * 4,
        row * cell * 4,
        (row + 1) * cell * 4,
      );
  });
  await write(target, board, 4, pictureBudgets.turn, sheetBest);
}

/** Which master is which: the second scene is the Ramadan night. */
const samples = {
  day: { name: "coffee-1", theme: "light" },
  night: { name: "coffee-1", theme: "dark" },
  ramadan: { name: "coffee-2", theme: "dark" },
};

async function makeSample(theme) {
  const from = samples[theme];
  const { data, width, height } = await readMaster(from.name, from.theme);
  const { small, large } = samplePictures[theme];
  for (const [size, budget] of [
    [small, pictureBudgets.sampleSmall],
    [large, pictureBudgets.sampleLarge],
  ]) {
    const pixels = await sharp(data, { raw: { width, height, channels: 3 } })
      .resize(size.avif.width, size.avif.height, { kernel: "lanczos3" })
      .raw()
      .toBuffer();
    await write(size.avif, pixels, 3, budget);
    await write(size.webp, pixels, 3, budget);
  }
}

const jobs = [
  {
    name: "front",
    masters: [front, frontBlack].map((name) => `${name}-dark`),
    make: makeFront,
  },
  {
    name: "shadow",
    masters: [front, frontBlack].map((name) => `${name}-dark`),
    make: makeShadow,
  },
  ...Object.keys(turnPictures).map((locale) => ({
    name: `turn-${locale}`,
    masters: turnNames(locale).flatMap((step) => [
      `turn-${step}-dark`,
      `turn-${step + turnBlack}-dark`,
    ]),
    make: () => makeTurn(locale),
  })),
  ...Object.keys(samples).map((theme) => ({
    name: `coffee-${theme}`,
    masters: [`${samples[theme].name}-${samples[theme].theme}`],
    make: () => makeSample(theme),
  })),
];

const word = process.argv[2] ?? "";
const chosen = jobs.filter((job) => job.name.includes(word));
if (!chosen.length) {
  console.error(
    `No picture called ${word}. There is ${jobs.map((job) => job.name).join(", ")}`,
  );
  process.exit(1);
}

await holdLock("export");
mkdirSync(OUT, { recursive: true });
try {
  for (const { name, masters, make } of chosen) {
    const missing = masters.filter(
      (master) =>
        !existsSync(`${MASTERS}${master}.json`) ||
        !existsSync(`${MASTERS}${master}.png`),
    );
    if (missing.length) {
      console.log(
        `${name}: ${missing.length} of ${masters.length} masters are not here (${missing[0]}), kept as it is`,
      );
      continue;
    }
    console.log(name);
    await make();
  }
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`Stopped: ${error.message}`);
  process.exit(1);
}
