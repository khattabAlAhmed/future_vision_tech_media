// Turns finished masters into the pictures the site ships (spec 0021.1,
// AC-R4): `npm run art:export`, or `npm run art:export -- web` for some.
//
// For each master in art/masters/ it checks the render, removes stray bright
// dots, fades the outer edge to transparent, writes AVIF at 480, 960 and 1440
// wide (small art has no 1440) and one WebP at 960 into public/art/r/, and
// updates the manifest. A piece with no master on this machine keeps the
// files it already has. One export runs at a time.
//
// An emblem (`moving` in art/pieces.mjs) also gives its moving light, as one
// AVIF on nothing, and two JPEG copies for the share images in src/assets/art/.

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import {
  avifWidths,
  budgets,
  layers,
  movingBudget,
  shareSize,
  shippedPieces,
  themes,
} from "../../art/pieces.mjs";
import { sourceHash } from "../../art/source.mjs";
import { holdLock } from "./lock.mjs";

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const MASTERS = root("art/masters/");
const OUT = root("public/art/r/");
const SHARE = root("src/assets/art/");
const MANIFEST = root("src/lib/brand/art-manifest.json");
const ERROR_ENTRY = root("src/lib/brand/art-error.json");

const grounds = { dark: [0x0e, 0x1f, 0x21], light: [0xf5, 0xf3, 0xef] };
/** The outer part of the picture that fades out, as a share of its height. */
const FADE = 0.06;

class Stop extends Error {}

/**
 * Removes a dot that is far brighter than every pixel round it. A thin line
 * or an edge always has a neighbour as bright as itself, so it is untouched.
 */
function withoutDots(data, width, height) {
  const clean = Buffer.from(data);
  let removed = 0;
  for (let y = 1; y < height - 1; y++)
    for (let x = 1; x < width - 1; x++) {
      const at = (y * width + x) * 3;
      for (let c = 0; c < 3; c++) {
        let brightest = 0;
        for (let j = -1; j <= 1; j++)
          for (let i = -1; i <= 1; i++)
            if (i || j)
              brightest = Math.max(
                brightest,
                data[at + (j * width + i) * 3 + c],
              );
        if (data[at + c] > brightest + 18) {
          clean[at + c] = brightest;
          removed++;
        }
      }
    }
  return { clean, removed };
}

/** The largest gap between the outermost pixels and the page colour. */
function groundGap(data, width, height, ground) {
  let gap = 0;
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      if (x >= 8 && y >= 8 && x < width - 8 && y < height - 8) continue;
      for (let c = 0; c < 3; c++)
        gap = Math.max(
          gap,
          Math.abs(data[(y * width + x) * 3 + c] - ground[c]),
        );
    }
  return gap;
}

const smooth = (t) => {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
};

/** How solid each pixel is: 0 on the border, 1 inside. */
function fadeMask(width, height) {
  const mask = Buffer.alloc(width * height);
  const reach = FADE * height;
  for (let y = 0; y < height; y++) {
    const v = smooth(Math.min(y, height - 1 - y) / reach);
    for (let x = 0; x < width; x++)
      mask[y * width + x] = Math.round(
        255 * v * smooth(Math.min(x, width - 1 - x) / reach),
      );
  }
  return mask;
}

/** The best quality that fits the budget. */
async function encode(pixels, width, height, format, budget, name) {
  const image = () => sharp(pixels, { raw: { width, height, channels: 4 } });
  const best = format === "avif" ? 68 : 88;
  const least = format === "avif" ? 45 : 70;
  let bytes = 0;
  for (let quality = best; quality >= least; quality -= 4) {
    const file =
      format === "avif"
        ? await image().avif({ quality, effort: 6 }).toBuffer()
        : await image()
            .webp({ quality, alphaQuality: 90, effort: 6 })
            .toBuffer();
    bytes = file.length;
    if (bytes <= budget) return { file, quality };
  }
  throw new Stop(
    `${name} at ${width} wide is ${(bytes / 1024).toFixed(1)} KB, over its ${budget / 1024} KB budget`,
  );
}

/** A master's pixels, once it is known to be the scene as it is now. */
async function readMaster(piece, name) {
  if (!existsSync(`${MASTERS}${name}.json`))
    throw new Stop(`${name} has no master. Render it`);
  const info = JSON.parse(readFileSync(`${MASTERS}${name}.json`, "utf8"));
  const size = layers[piece.layer];
  if (info.source !== sourceHash(piece))
    throw new Stop(`${name} was drawn from an older scene. Render it again`);
  const { data, info: got } = await sharp(`${MASTERS}${name}.png`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (got.width !== size.width || got.height !== size.height)
    throw new Stop(`${name} is ${got.width} by ${got.height}, not a master`);
  return { info, size, data };
}

const shortHash = (file) =>
  createHash("sha256").update(file).digest("hex").slice(0, 10);

/**
 * The moving light, drawn on black, as light alone: how bright a pixel is
 * becomes how solid it is, and its colour is kept at full strength.
 */
async function exportMoving(piece, theme) {
  const name = `${piece.name}-${theme}-moving`;
  const { data, size } = await readMaster(piece, name);
  const width = 960;
  const height = Math.round((width * size.height) / size.width);
  const { clean } = withoutDots(data, size.width, size.height);
  const rgb = await sharp(clean, { raw: { ...size, channels: 3 } })
    .resize(width, height, { kernel: "lanczos3" })
    // The light has no hard edges to keep, and grain is what weighs.
    .blur(piece.world === "seen" ? 1.2 : 0.5)
    .raw()
    .toBuffer();
  const mask = fadeMask(width, height);
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const [r, g, b] = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    const peak = Math.max(r, g, b);
    // Under 6 of 255 it is only grain.
    const solid = smooth((peak - 6) / 24) * peak;
    const k = peak > 0 ? 255 / peak : 0;
    pixels[i * 4] = Math.round(r * k);
    pixels[i * 4 + 1] = Math.round(g * k);
    pixels[i * 4 + 2] = Math.round(b * k);
    pixels[i * 4 + 3] = Math.round((solid * mask[i]) / 255);
    // Colour nobody sees still costs bytes, so it is laid flat.
    if (pixels[i * 4 + 3] < 2) pixels.fill(255, i * 4, i * 4 + 3);
  }
  const { file, quality } = await encode(
    pixels,
    width,
    height,
    "avif",
    movingBudget,
    name,
  );
  const path = `${name}-${width}.${shortHash(file)}.avif`;
  writeFileSync(`${OUT}${path}`, file);
  console.log(
    `  ${path}  ${(file.length / 1024).toFixed(1)} of ${movingBudget / 1024} KB, quality ${quality}`,
  );
  return { file: path, width, height, bytes: file.length };
}

/**
 * The share images' copies, from the dark master: the emblem and its light on
 * the page colour, near the edge away from the words. Never mirrored, only
 * placed: at the right for a language read from the left, and the other way.
 */
async function exportShare(piece) {
  const { data, size } = await readMaster(piece, `${piece.name}-dark`);
  const [w, h] = [shareSize.width, shareSize.height];
  // Where the emblem is: everything plainly not the page colour.
  let [left, right, top, bottom] = [size.width, 0, size.height, 0];
  for (let y = 0; y < size.height; y += 2)
    for (let x = 0; x < size.width; x += 2) {
      const at = (y * size.width + x) * 3;
      const gap = Math.max(
        ...grounds.dark.map((value, c) => Math.abs(data[at + c] - value)),
      );
      if (gap < 40) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  const scale = Math.min(570 / (bottom - top), 660 / (right - left));
  const art = await sharp(data, { raw: { ...size, channels: 3 } })
    .resize(Math.round(size.width * scale), null, { kernel: "lanczos3" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const y = Math.round(h / 2 - ((top + bottom) / 2) * scale);
  const place = async (dir) => {
    const x = Math.round(
      dir === "ltr" ? w - 36 - right * scale : 36 - left * scale,
    );
    const board = Buffer.alloc(w * h * 3);
    for (let i = 0; i < board.length; i++) board[i] = grounds.dark[i % 3];
    const from = Math.max(0, x);
    const until = Math.min(w, x + art.info.width);
    for (let row = 0; row < h; row++) {
      const source = row - y;
      if (source < 0 || source >= art.info.height) continue;
      art.data.copy(
        board,
        (row * w + from) * 3,
        (source * art.info.width + from - x) * 3,
        (source * art.info.width + until - x) * 3,
      );
    }
    const file = await sharp(board, {
      raw: { width: w, height: h, channels: 3 },
    })
      .jpeg({ quality: 84, chromaSubsampling: "4:4:4", mozjpeg: true })
      .toBuffer();
    const path = `${piece.name}-share-${dir}.jpg`;
    writeFileSync(`${SHARE}${path}`, file);
    console.log(`  ${path}  ${(file.length / 1024).toFixed(1)} KB`);
    return { file: path, width: w, height: h, bytes: file.length };
  };
  return { ltr: await place("ltr"), rtl: await place("rtl") };
}

async function exportTheme(piece, theme) {
  const name = `${piece.name}-${theme}`;
  const { info, size, data } = await readMaster(piece, name);
  const ground = groundGap(data, size.width, size.height, grounds[theme]);
  if (ground > 3)
    throw new Stop(
      `${name} is ${ground} of 255 away from the page colour at its border (3 allowed)`,
    );
  const { clean, removed } = withoutDots(data, size.width, size.height);

  const picture = async (width, format) => {
    const height = Math.round((width * size.height) / size.width);
    // Colour and fade are kept apart until the end, so the colour runs on
    // under the fade and no dark rim can show.
    const rgb = await sharp(clean, { raw: { ...size, channels: 3 } })
      .resize(width, height, { kernel: "lanczos3" })
      .raw()
      .toBuffer();
    const mask = fadeMask(width, height);
    const pixels = Buffer.alloc(width * height * 4);
    for (let i = 0; i < width * height; i++) {
      rgb.copy(pixels, i * 4, i * 3, i * 3 + 3);
      pixels[i * 4 + 3] = mask[i];
    }
    const budget = budgets[format][width];
    const { file, quality } = await encode(
      pixels,
      width,
      height,
      format,
      budget,
      `${name}.${format}`,
    );
    const path = `${name}-${width}.${shortHash(file)}.${format}`;
    writeFileSync(`${OUT}${path}`, file);
    console.log(
      `  ${path}  ${(file.length / 1024).toFixed(1)} of ${budget / 1024} KB, quality ${quality}`,
    );
    return { file: path, width, height, bytes: file.length };
  };

  console.log(
    `${name}: border within ${ground}, fills ${Math.round(info.fill * 100)}%, ${removed} dots removed`,
  );
  const avif = [];
  for (const width of avifWidths(piece.layer))
    avif.push(await picture(width, "avif"));
  return {
    samples: info.samples,
    fill: Number(info.fill.toFixed(3)),
    ground,
    avif,
    webp: await picture(960, "webp"),
    ...(piece.moving ? { moving: await exportMoving(piece, theme) } : {}),
  };
}

const named = process.argv.slice(2);
const unknown = named.filter(
  (name) => !shippedPieces.some((piece) => piece.name === name),
);
if (unknown.length) {
  console.error(`No finished piece called ${unknown.join(", ")}`);
  process.exit(1);
}

// Each export reads the manifest, writes it whole, then deletes what it does
// not name, so two at once would lose each other's pictures.
await holdLock("export");

mkdirSync(OUT, { recursive: true });
mkdirSync(SHARE, { recursive: true });
const before = existsSync(MANIFEST)
  ? JSON.parse(readFileSync(MANIFEST, "utf8")).pieces
  : {};
const after = {};
try {
  for (const piece of shippedPieces) {
    const old = before[piece.name];
    if (old) after[piece.name] = old;
    if (named.length && !named.includes(piece.name)) continue;
    const missing = themes.filter(
      (theme) => !existsSync(`${MASTERS}${piece.name}-${theme}.json`),
    );
    if (missing.length === themes.length) {
      console.log(
        `${piece.name}: no master here, ${old ? "kept as it is" : "skipped"}`,
      );
      continue;
    }
    if (missing.length)
      throw new Stop(`${piece.name} has no ${missing[0]} master`);
    after[piece.name] = {
      source: sourceHash(piece),
      dark: await exportTheme(piece, "dark"),
      light: await exportTheme(piece, "light"),
      ...(piece.moving ? { share: await exportShare(piece) } : {}),
    };
  }
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`Stopped: ${error.message}`);
  process.exit(1);
}

writeFileSync(MANIFEST, `${JSON.stringify({ pieces: after }, null, 2)}\n`);

// The error page is a client component. It gets the addresses of its own
// picture in a file of their own, so its code never holds the manifest.
const pictures = ({ avif, webp }) => ({ avif, webp });
const errorPiece = after.error
  ? { dark: pictures(after.error.dark), light: pictures(after.error.light) }
  : null;
writeFileSync(
  ERROR_ENTRY,
  `${JSON.stringify({ piece: errorPiece }, null, 2)}\n`,
);

// Only now, with the new manifest in place, remove what nothing names.
const used = new Set(
  Object.values(after).flatMap((piece) =>
    themes.flatMap((theme) =>
      [...piece[theme].avif, piece[theme].webp, piece[theme].moving]
        .filter(Boolean)
        .map((picture) => picture.file),
    ),
  ),
);
for (const file of readdirSync(OUT))
  if (!used.has(file)) {
    rmSync(`${OUT}${file}`);
    console.log(`  removed ${file}`);
  }
