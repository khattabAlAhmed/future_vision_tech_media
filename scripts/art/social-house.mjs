// The light layers of the Social media page (spec 0023.8, AC-H4): the house at
// dusk, its lamps in four groups, and one window from near with its shutters
// and its light. The band of plaster comes from the same scene. Used by
// social-page.mjs.

import { fileURLToPath } from "node:url";

import { views } from "../../art/house-layout.mjs";
import { pieces } from "../../art/pieces.mjs";
import {
  closePictures,
  friezePicture,
  houses,
  pictureBudgets,
} from "../../src/components/services/social-media/pictures.ts";
import { byteOf } from "./in-light.mjs";
import {
  checkWeight,
  readMaster,
  Stop,
  writeLayer,
  writePicture,
} from "./page-art.mjs";
import {
  blurred,
  everyPixel,
  lightOf,
  open,
  smooth,
} from "./social-pixels.mjs";

const gainOf = (name) => pieces.find((piece) => piece.name === name).light.gain;

/** The phone's pictures are seen smaller, so they need less. */
const quality = {
  wide: { base: 85, light: 86 },
  phone: { base: 67, light: 74 },
};

/** Three passes of a plain average, across and then down, come close to a soft round spot. */
function softened(light, width, height, sigma) {
  const reach = Math.max(1, Math.round(sigma * 0.98));
  let from = light;
  for (let pass = 0; pass < 6; pass++) {
    const isAcross = pass % 2 === 0;
    const [length, lines] = isAcross ? [width, height] : [height, width];
    const [step, next] = isAcross ? [1, width] : [width, 1];
    const to = new Float32Array(from.length);
    for (let line = 0; line < lines; line++) {
      const at = (i) =>
        i >= 0 && i < length ? from[line * next + i * step] : 0;
      let sum = 0;
      for (let i = -reach; i <= reach; i++) sum += at(i);
      for (let i = 0; i < length; i++) {
        to[line * next + i * step] = sum / (2 * reach + 1);
        sum += at(i + reach + 1) - at(i - reach);
      }
    }
    from = to;
  }
  return from;
}

/**
 * The lamps of one group, grey. A real lens lets a lit window bloom a little:
 * near it, and further out.
 */
function bloomed(light, width, height, meter) {
  const near = softened(light, width, height, 0.1 * meter);
  const far = softened(light, width, height, 0.42 * meter);
  return Buffer.from(
    light.map((own, i) => byteOf(own * 0.93 + near[i] * 0.05 + far[i] * 0.045)),
  );
}

/** The dusk of the house, and its lamps in four pictures one under the other. */
export async function writeHouse(view) {
  const { width, height, gain, base, light } = houses[view];
  const drawn = {
    base: gainOf(`house-${view}-base`),
    light: gainOf(`house-${view}-lamps`),
  };
  if (gain.base !== drawn.base || gain.light !== drawn.light)
    throw new Stop(`pictures.ts has another gain for the ${view} house`);

  const dusk = await readMaster(`house-${view}-base`);
  await writeLayer(base, dusk.data, 3, quality[view].base, true);

  const three = await readMaster(`house-${view}-lamps`);
  const fourth = await readMaster(`house-${view}-lamps`, "dark", "fourth");
  const meter = width / views[view].frame[2];
  const rows = light.height / 4;
  const groups = await Promise.all(
    [0, 1, 2, 3].map((group) => {
      const [from, channel] = group < 3 ? [three, group] : [fourth, 0];
      const lamps = Float32Array.from(
        { length: width * height },
        (_, i) => lightOf[from.data[i * 3 + channel]],
      );
      return open(bloomed(lamps, width, height, meter), width, height, 1)
        .resize(light.width, rows, { kernel: "lanczos3" })
        .extractChannel(0)
        .raw()
        .toBuffer();
    }),
  );
  await writeLayer(light, Buffer.concat(groups), 1, quality[view].light);
  checkWeight(`the ${view} house`, [base, light], pictureBudgets.live[view]);
}

/** The tone curve of the near window: a little darker in the dark. Gives 0 to 255. */
function toned(light, exposure) {
  const bright = light * exposure;
  const deep = (bright * bright) / (bright + 0.01);
  const bent = (deep * (1 + deep / 4)) / (1 + deep);
  return Math.min(255, 255 * bent ** (1 / 2.2));
}

/** What is seen in the picture of the near window, in the units of close.glsl. */
const NEAR = { width: 3.6, height: 5 };
/** The foot of the half moon. */
const SPRING = 0.74;

/** How far a point of the wall is from the plaster round the window. Below 0 is on it. */
function fromWindow(x, y) {
  const arch = (y > SPRING ? Math.hypot(x, y - SPRING) : Math.abs(x)) - 1.555;
  const sill = Math.max(Math.abs(x) - 1.72, y + 2, -2.41 - y);
  return Math.min(Math.max(arch, -2.06 - y), sill);
}
const hash = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Soft chance: the same at the same place, from 0 to 1. */
function noise(x, y) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [smooth(0, 1, x - i), smooth(0, 1, y - j)];
  const row = (k) => hash(i, k) * (1 - u) + hash(i + 1, k) * u;
  return row(j) * (1 - v) + row(j + 1) * v;
}

/**
 * How the wall round the near window ends, for every pixel: `kept` fades it out
 * unevenly before the picture ends, and `away` is how far a point is from the
 * window.
 */
function wallEnd(width, height) {
  const kept = new Float64Array(width * height);
  const away = new Float64Array(width * height);
  everyPixel(width, height, (i, px, py) => {
    const x = (px / width - 0.5) * NEAR.width;
    const y = (0.5 - py / height) * NEAR.height;
    away[i] = fromWindow(x, y);
    const edge = away[i] + 0.1 * (noise(x * 6, y * 9) - 0.5);
    const inside = Math.min(
      NEAR.width / 2 - Math.abs(x),
      NEAR.height / 2 - Math.abs(y),
    );
    kept[i] = (1 - smooth(0.02, 0.21, edge)) * smooth(0, 0.07, inside);
  });
  return { kept, away };
}

/** A master of close.glsl in its finished colours, with how solid each pixel is. */
async function finished(name, exposure) {
  const { data, width, height } = await readMaster(name);
  const cover = await readMaster(name, "dark", "cover");
  const gain = gainOf(name);
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const solid = cover.data[i * 3] / 255;
    if (solid < 0.02) continue;
    for (let c = 0; c < 3; c++)
      pixels[i * 4 + c] = toned(
        (lightOf[data[i * 3 + c]] * gain) / solid,
        exposure,
      );
    pixels[i * 4 + 3] = Math.round(255 * solid);
  }
  return { pixels, width, height };
}

const resized = ({ pixels, width, height }, channels, to) =>
  open(pixels, width, height, channels)
    .resize(to.width, to.height)
    .raw()
    .toBuffer();

const PUBLIC =
  process.env.ART_OUT ??
  fileURLToPath(new URL("../../public", import.meta.url));
/**
 * A layer on nothing. Its uneven edge weighs more than its bricks, and nobody
 * sees a small step in it, so how solid it is gets a lower quality than usual.
 */
const writeCutOut = ({ src, width, height }, pixels, quality) =>
  open(pixels, width, height, 4)
    .webp({ quality, alphaQuality: 70, effort: 6, smartSubsample: true })
    .toFile(`${PUBLIC}${src}`);

async function writeNearWindow() {
  const window = await finished("close-window", 0.8);
  const { pixels, width, height } = window;
  const { kept, away } = wallEnd(width, height);
  // The bricks go out of focus where the wall ends.
  const soft = await open(pixels, width, height, 4)
    .removeAlpha()
    .blur(2.2)
    .raw()
    .toBuffer();
  for (let i = 0; i < width * height; i++) {
    const share = smooth(0.05, 0.16, away[i]);
    for (let c = 0; c < 3 && share; c++)
      pixels[i * 4 + c] += (soft[i * 3 + c] - pixels[i * 4 + c]) * share;
    pixels[i * 4 + 3] = Math.round(pixels[i * 4 + 3] * kept[i]);
  }
  const to = closePictures.window;
  await writeCutOut(to, await resized(window, 4, to), 60);
}

/** Its lamp alone, grey and already bent for the eye, with the bloom of a lens. */
async function writeNearGlow() {
  const { data, width, height } = await readMaster("close-lamps");
  const gain = gainOf("close-lamps");
  const pixels = Buffer.alloc(width * height);
  for (let i = 0; i < pixels.length; i++)
    pixels[i] = toned(lightOf[data[i * 3]] * gain, 1.5);
  const near = await blurred(pixels, width, height, 16);
  const far = await blurred(pixels, width, height, 60);
  const { kept } = wallEnd(width, height);
  for (let i = 0; i < pixels.length; i++) {
    const dark =
      (1 - pixels[i] / 255) *
      (1 - (0.16 * near[i]) / 255) *
      (1 - (0.14 * far[i]) / 255);
    pixels[i] = Math.floor(255 * (1 - dark)) * kept[i];
  }
  const to = closePictures.glow;
  const small = await open(pixels, width, height, 1)
    .resize(to.width, to.height)
    .extractChannel(0)
    .raw()
    .toBuffer();
  await writeLayer(to, small, 1, 52);
}

/** The near window, its light and its shutters. */
export async function writeClose() {
  const { window, glow, shutters } = closePictures;
  await writeNearWindow();
  await writeNearGlow();
  for (const side of ["start", "end"]) {
    const leaf = await finished(`close-${side}`, 0.95);
    const small = await resized(leaf, 4, shutters[side]);
    await writeCutOut(shutters[side], small, 62);
  }
  checkWeight(
    "the near window",
    [window, glow, shutters.start, shutters.end],
    pictureBudgets.close,
  );
}

/** The plaster band. It fills its frame and repeats. */
export async function writeFrieze() {
  const { data, width, height } = await readMaster("close-frieze");
  const gain = gainOf("close-frieze");
  const pixels = Buffer.from(
    data.map((byte) => toned(lightOf[byte] * gain, 0.9)),
  );
  const small = await resized({ pixels, width, height }, 3, friezePicture.webp);
  await writePicture(friezePicture, small, 3, pictureBudgets.small);
}
