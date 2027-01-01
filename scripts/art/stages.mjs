// The film of a piece while it is made, for the shared service page:
// `npm run art:stages -- design`, or `-- design --theme=dark` for one theme.
//
// It draws the frames that are not in art/masters/stages/ yet, shrinks them and
// writes public/art/stages/<piece>/<theme>/: `f-00.avif` and on, `run-0.avif`
// and on for a loop, `s/` with the same for phones, and the finished thing at
// rest in two sizes. A run that stops goes on where it was; `--again`, or a
// change to the scene, draws every frame anew. A film takes 15 to 60 minutes.
//
// All frames of one film share one quality, the best that keeps the whole film
// within its weight, so no frame looks softer than the one beside it.

import { spawnSync } from "node:child_process";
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

import { pieces } from "../../art/pieces.mjs";
import { filmHash } from "../../art/source.mjs";
import { holdLock } from "./lock.mjs";

const KB = 1024;
const root = (path) => fileURLToPath(new URL(`../../${path}`, import.meta.url));
const MASTERS = root("art/masters/stages/");
/** `ART_OUT` names another folder, to compare new files with the ones in use. */
const OUT = `${process.env.ART_OUT ?? root("public")}/art/stages/`;

/** The film and its copy for phones: folder, width, the most it may weigh. */
const films = [
  { folder: "", width: 960, most: 600 * KB },
  { folder: "s/", width: 480, most: 250 * KB },
];
const rests = [
  { name: "rest", width: 1440, most: 130 * KB },
  { name: "rest-s", width: 960, most: 60 * KB },
];
/** Light samples a pixel for a frame. It is shrunk to half afterwards. */
const SAMPLES = 64;
/** The page's own colour, behind a film. */
const grounds = { dark: [0x0e, 0x1f, 0x21], light: [0xf5, 0xf3, 0xef] };

const ramp = (from, to, value) => {
  const t = Math.min(1, Math.max(0, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/**
 * One picture at its shipped size. Its margin settles on exactly the page's
 * colour before it is compressed: the last trace of light there would cost
 * weight and come back as small blocks. Only faint light settles; a thing that
 * stands there is left as it is.
 */
async function shrink(input, width, theme) {
  const height = (width * 3) / 4;
  const ground = grounds[theme];
  const data = await sharp(input)
    .removeAlpha()
    .resize(width, height, { kernel: "lanczos3" })
    .raw()
    .toBuffer();
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const edge = Math.min(
        (Math.min(x, width - 1 - x) + 0.5) / width,
        (Math.min(y, height - 1 - y) + 0.5) / height,
      );
      if (edge > 0.085) continue;
      const at = (y * width + x) * 3;
      const off = Math.max(
        ...ground.map((value, k) => Math.abs(data[at + k] - value)),
      );
      const keep = Math.max(ramp(0.045, 0.085, edge), ramp(8, 18, off));
      ground.forEach((value, k) => {
        data[at + k] = Math.round(value + (data[at + k] - value) * keep);
      });
    }
  return sharp(data, { raw: { width, height, channels: 3 } })
    .png()
    .toBuffer();
}

const encoders = {
  avif: (image, quality) =>
    sharp(image)
      .avif({ quality, effort: 8, chromaSubsampling: "4:4:4", tune: "ssim" })
      .toBuffer(),
  webp: (image, quality) =>
    sharp(image).webp({ quality, effort: 6, smartSubsample: true }).toBuffer(),
};

/** All pictures in the best quality at which together they stay within `most`. */
async function fit(images, format, most, high) {
  const encode = async (list, quality) => {
    const files = await Promise.all(
      list.map((image) => encoders[format](image, quality)),
    );
    const weight = files.reduce((sum, file) => sum + file.length, 0);
    return { files, quality, weight };
  };
  // Every fifth frame is enough to come near it; then the whole film decides.
  const some = images.filter((_, i) => images.length < 9 || i % 5 === 2);
  let [low, top] = [18, high];
  while (low < top) {
    const quality = Math.ceil((low + top) / 2);
    const { weight } = await encode(some, quality);
    if ((weight * images.length) / some.length <= most) low = quality;
    else top = quality - 1;
  }
  for (let quality = Math.min(high, low + 1); quality > 10; quality--) {
    const made = await encode(images, quality);
    if (made.weight <= most) return made;
  }
  throw new Error("It does not fit, even at the lowest quality");
}

const number = (from) => (_, i) => `${from}${String(i).padStart(2, "0")}`;
const framesOf = ({ stages, steps, run }) => [
  ...Array.from({ length: stages * steps + 1 }, number("f-")),
  ...Array.from({ length: run }, (_, i) => `run-${i}`),
];

/** Draws what is missing. A frame on disk is always whole, so it is kept. */
function draw(piece, theme, again) {
  const folder = `${MASTERS}${piece.name}-${theme}/`;
  const note = `${folder}drawn.json`;
  const source = filmHash(piece);
  mkdirSync(folder, { recursive: true });
  const drawnFrom = existsSync(note)
    ? JSON.parse(readFileSync(note, "utf8")).source
    : null;
  if (again || drawnFrom !== source) {
    if (drawnFrom && !again) console.log("The scene changed: drawing anew");
    for (const file of readdirSync(folder)) rmSync(folder + file);
    writeFileSync(note, `${JSON.stringify({ source })}\n`);
  }
  const missing = (names) =>
    names.filter((name) => !existsSync(`${folder}${name}.png`));
  const render = (names, samples) => {
    // A second go, in case the graphics chip was taken away in the middle.
    for (let go = 0; go < 2 && missing(names).length; go++)
      spawnSync(
        process.execPath,
        [
          root("scripts/art/render.mjs"),
          piece.name,
          "--film=1",
          `--theme=${theme}`,
          `--frames=${missing(names).join(",")}`,
          ...samples,
        ],
        { stdio: "inherit" },
      );
    if (missing(names).length)
      throw new Error(`Not drawn: ${missing(names).join(", ")}`);
  };
  render(framesOf(piece.film), [`--spp=${SAMPLES}`]);
  render(["rest"], []);
  return folder;
}

async function ship(piece, theme, from) {
  const names = framesOf(piece.film);
  const to = `${OUT}${piece.name}/${theme}/`;
  mkdirSync(`${to}s`, { recursive: true });
  for (const { folder, width, most } of films) {
    const images = await Promise.all(
      names.map((name) => shrink(`${from}${name}.png`, width, theme)),
    );
    const { files, quality, weight } = await fit(images, "avif", most, 72);
    for (const old of readdirSync(to + folder))
      if (/^(f|run)-\d+\.avif$/.test(old) && !names.includes(old.slice(0, -5)))
        rmSync(to + folder + old);
    files.forEach((file, i) =>
      writeFileSync(`${to}${folder}${names[i]}.avif`, file),
    );
    console.log(
      `${piece.name} ${theme} at ${width}: ${files.length} frames, ${Math.round(weight / KB)} of ${most / KB} KB, quality ${quality}`,
    );
  }
  for (const { name, width, most } of rests)
    for (const format of Object.keys(encoders)) {
      const image = await shrink(`${from}rest.png`, width, theme);
      const { files, quality } = await fit([image], format, most, 88);
      writeFileSync(`${to}${name}.${format}`, files[0]);
      console.log(
        `  ${name}.${format} ${Math.round(files[0].length / KB)} KB, quality ${quality}`,
      );
    }
}

/** What the page needs to know about a film. */
const described = ({ film: { stages, steps, run, box } }) => ({
  w: 960,
  h: 720,
  steps,
  rests: Array.from({ length: stages + 1 }, (_, i) => i * steps),
  run,
  box,
});

const args = process.argv.slice(2);
const names = args.filter((arg) => !arg.startsWith("--"));
const only = args.find((arg) => arg.startsWith("--theme="))?.slice(8);
const filmed = pieces.filter((piece) => piece.film);
const wanted = filmed.filter((piece) => names.includes(piece.name));
if (!names.length || wanted.length < new Set(names).size) {
  console.error(
    `Name one of these: ${filmed.map((piece) => piece.name).join(", ")}`,
  );
  process.exit(1);
}

await holdLock("stages");
for (const piece of wanted) {
  for (const theme of piece.film.themes.filter((t) => !only || t === only))
    await ship(piece, theme, draw(piece, theme, args.includes("--again")));
  console.log(`${piece.name}: ${JSON.stringify(described(piece))}`);
}
