// What the scripts for the main service pages share (spec 0023): read a
// finished master, cut a thing out of its ground, fade a picture into the
// page, and write files that fit their budget. Used by the scripts beside it,
// one for each page.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { layers, pieces } from "../../art/pieces.mjs";
import { sourceHash } from "../../art/source.mjs";
import { holdLock } from "./lock.mjs";

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const MASTERS = root("art/masters/");
const PUBLIC = root("public");

/** A reason to stop that the person at the keyboard can act on. */
class Stop extends Error {}

const encoders = {
  avif: (image, quality) => image.avif({ quality, effort: 6 }),
  webp: (image, quality) =>
    image.webp({ quality, alphaQuality: 90, effort: 6 }),
};
const range = { avif: [66, 46], webp: [90, 70] };

/** Writes one file in the best quality that fits the budget. */
export async function write(target, pixels, channels, budget, start) {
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

/** Both files of one picture. */
export async function writePicture(picture, pixels, channels, budget) {
  await write(picture.avif, pixels, channels, budget);
  await write(picture.webp, pixels, channels, budget);
}

/** A master's pixels, once it is known to be the scene as it is now. */
export async function readMaster(name, theme = "dark") {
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

/**
 * A thing on nothing. It is drawn twice, in its colours and in black on the
 * same ground, and the black one says how solid each pixel is. `crisp` brings
 * back the fine marks that making it smaller washes out.
 */
export async function cutOut(
  name,
  blackName,
  toWidth,
  toHeight = toWidth,
  { crisp = false } = {},
) {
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
  const small = await sharp(pixels, { raw: { width, height, channels: 4 } })
    .resize(toWidth, toHeight, { kernel: "lanczos3" })
    .raw()
    .toBuffer();
  if (!crisp) return small;
  return sharp(small, {
    raw: { width: toWidth, height: toHeight, channels: 4 },
  })
    .sharpen({ sigma: 0.6, m1: 0.4, m2: 1.2 })
    .raw()
    .toBuffer();
}

/** How many rows from the top are bare ground in every scene that fades. */
const BARE_ROWS = 12;

/**
 * A picture that ends in the page's own ground. A lossy file cannot hold one
 * exact colour, so the outer `band` of it (a share of its width) fades to
 * nothing. The ground it was drawn on is brought to `ground` first, because
 * the renderer's tone curve moves it a little.
 */
export async function fadeOut(name, theme, { width, height }, ground, band) {
  const master = await readMaster(name, theme);
  const raw = await sharp(master.data, {
    raw: { width: master.width, height: master.height, channels: 3 },
  })
    .resize(width, height, { kernel: "lanczos3" })
    .raw()
    .toBuffer();
  const gain = ground.map((value, c) => {
    let sum = 0;
    for (let i = 0; i < width * BARE_ROWS; i++) sum += raw[i * 3 + c];
    return (value * width * BARE_ROWS) / sum;
  });
  const pixels = Buffer.alloc(width * height * 4);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const i = y * width + x;
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
      const near = Math.min(1, edge / (width * band));
      for (let c = 0; c < 3; c++)
        pixels[i * 4 + c] = Math.min(255, Math.round(raw[i * 3 + c] * gain[c]));
      pixels[i * 4 + 3] = Math.round(255 * near * near * (3 - 2 * near));
    }
  return pixels;
}

/**
 * Runs the jobs whose name holds the word given on the command line, or all
 * of them. A job is `{ name, masters, make }`. One whose masters are not on
 * this machine keeps the files it already has.
 */
export async function runJobs(folder, jobs) {
  const word = process.argv[2] ?? "";
  const chosen = jobs.filter((job) => job.name.includes(word));
  if (!chosen.length) {
    console.error(
      `No picture called ${word}. There is ${jobs.map((job) => job.name).join(", ")}`,
    );
    process.exit(1);
  }
  await holdLock("export");
  mkdirSync(root(`public/art/${folder}/`), { recursive: true });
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
}
