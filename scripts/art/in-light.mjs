// Cutting a thing out of its ground and making it smaller, worked out in light
// and not in bytes. Glass, soft edges and thin bright lines keep their
// brightness that way. Used by identity-page.mjs and film-page.mjs.

import sharp from "sharp";

import { readMaster } from "./page-art.mjs";

/** @typedef {{ pixels: Float32Array, width: number, height: number }} Light
 *   Four numbers a pixel: red, green and blue as light, then how solid it is. */

const lightOf = Float32Array.from({ length: 256 }, (_, i) => (i / 255) ** 2.2);
export const byteOf = (light) =>
  Math.round(255 * Math.min(1, Math.max(0, light)) ** (1 / 2.2));

/** A master that fills its frame. */
export async function readInLight(name) {
  const { data, width, height } = await readMaster(name);
  const pixels = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    for (let c = 0; c < 3; c++) pixels[i * 4 + c] = lightOf[data[i * 3 + c]];
    pixels[i * 4 + 3] = 1;
  }
  return { pixels, width, height };
}

/** A master on nothing. Its black twin says how solid each pixel is. */
export async function cutInLight(name) {
  const { data, width, height } = await readMaster(name);
  const { data: black } = await readMaster(`${name}-black`);
  const ground = [0, 1, 2].map((c) => lightOf[data[c]]);
  const white = lightOf[black[1]];
  const pixels = new Float32Array(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const dark = 1 - Math.min(1, lightOf[black[i * 3 + 1]] / white);
    // Grain on the ground is gone and the inside is quite solid.
    const solid = Math.min(1, Math.max(0, (dark - 0.022) / 0.966));
    if (solid < 0.004) continue;
    for (let c = 0; c < 3; c++) {
      const own = lightOf[data[i * 3 + c]] - ground[c] * (1 - solid);
      pixels[i * 4 + c] = Math.max(0, own / solid);
    }
    pixels[i * 4 + 3] = solid;
  }
  return { pixels, width, height };
}

/** For each new pixel, the old ones it is made of and their shares: a soft round spot. */
function spots(from, to) {
  const step = from / to;
  const reach = Math.max(1, step);
  return Array.from({ length: to }, (_, i) => {
    const middle = (i + 0.5) * step - 0.5;
    const spot = [];
    const first = Math.ceil(middle - 1.5 * reach);
    for (let k = first; k <= middle + 1.5 * reach; k++) {
      const far = Math.abs(k - middle) / reach;
      const share = far < 0.5 ? 0.75 - far * far : 0.5 * (1.5 - far) ** 2;
      if (share > 0)
        spot.push({ at: Math.min(from - 1, Math.max(0, k)), share });
    }
    const whole = spot.reduce((sum, { share }) => sum + share, 0);
    return spot.map(({ at, share }) => ({ at, share: share / whole }));
  });
}

/** Smaller, first across and then down. A half solid pixel gives half its colour. */
export function shrink({ pixels, width, height }, toWidth, toHeight) {
  const across = new Float32Array(toWidth * height * 4);
  spots(width, toWidth).forEach((spot, x) => {
    for (let y = 0; y < height; y++)
      for (const { at, share } of spot) {
        const from = (y * width + at) * 4;
        const to = (y * toWidth + x) * 4;
        const solid = pixels[from + 3] * share;
        for (let c = 0; c < 3; c++) across[to + c] += pixels[from + c] * solid;
        across[to + 3] += solid;
      }
  });
  const small = new Float32Array(toWidth * toHeight * 4);
  spots(height, toHeight).forEach((spot, y) => {
    for (let x = 0; x < toWidth; x++)
      for (const { at, share } of spot)
        for (let c = 0; c < 4; c++)
          small[(y * toWidth + x) * 4 + c] +=
            across[(at * toWidth + x) * 4 + c] * share;
  });
  for (let i = 0; i < small.length; i += 4)
    if (small[i + 3] > 1e-4)
      for (let c = 0; c < 3; c++) small[i + c] /= small[i + 3];
  return { pixels: small, width: toWidth, height: toHeight };
}

/** Four bytes a pixel, ready to write. `crisp` brings back fine marks. */
export async function toBytes({ pixels, width, height }, crisp = false) {
  const bytes = Buffer.alloc(width * height * 4);
  for (let i = 0; i < bytes.length; i += 4) {
    if (pixels[i + 3] < 0.006) continue;
    for (let c = 0; c < 3; c++) bytes[i + c] = byteOf(pixels[i + c]);
    bytes[i + 3] = Math.round(255 * Math.min(1, pixels[i + 3]));
  }
  if (!crisp) return bytes;
  return sharp(bytes, { raw: { width, height, channels: 4 } })
    .sharpen({ sigma: 0.6, m1: 0.5, m2: 1.4 })
    .raw()
    .toBuffer();
}
