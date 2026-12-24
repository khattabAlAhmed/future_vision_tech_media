// Turns finished masters into the pictures the site ships (spec 0021.1,
// AC-R4): `npm run art:export`, or `npm run art:export -- web` for some.
//
// For each master in art/masters/ it checks the render, removes stray bright
// dots, fades the outer edge to transparent, writes AVIF at 480, 960 and 1440
// wide and one WebP at 960 into public/art/r/, and updates the manifest. A
// piece with no master on this machine keeps the files it already has.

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

import { budgets, layers, shippedPieces, themes } from "../../art/pieces.mjs";
import { sourceHash } from "../../art/source.mjs";

const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const MASTERS = root("art/masters/");
const OUT = root("public/art/r/");
const MANIFEST = root("src/lib/brand/art-manifest.json");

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

async function exportTheme(piece, theme) {
  const name = `${piece.name}-${theme}`;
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
    const hash = createHash("sha256").update(file).digest("hex").slice(0, 10);
    const path = `${name}-${width}.${hash}.${format}`;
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
  for (const width of Object.keys(budgets.avif).map(Number))
    avif.push(await picture(width, "avif"));
  return {
    samples: info.samples,
    fill: Number(info.fill.toFixed(3)),
    ground,
    avif,
    webp: await picture(960, "webp"),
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

mkdirSync(OUT, { recursive: true });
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
    };
  }
} catch (error) {
  if (!(error instanceof Stop)) throw error;
  console.error(`Stopped: ${error.message}`);
  process.exit(1);
}

writeFileSync(MANIFEST, `${JSON.stringify({ pieces: after }, null, 2)}\n`);

// Only now, with the new manifest in place, remove what nothing names.
const used = new Set(
  Object.values(after).flatMap((piece) =>
    themes.flatMap((theme) =>
      [...piece[theme].avif, piece[theme].webp].map((picture) => picture.file),
    ),
  ),
);
for (const file of readdirSync(OUT))
  if (!used.has(file)) {
    rmSync(`${OUT}${file}`);
    console.log(`  removed ${file}`);
  }
