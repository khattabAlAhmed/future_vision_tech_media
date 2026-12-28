// Small helpers for the pictures of the Social media page: bytes as light and
// back, a soft step, and sharp for plain pixels. Used by the social-*.mjs
// scripts beside it.

import sharp from "sharp";

/** The light that each byte of a picture stands for. */
export const lightOf = Float64Array.from(
  { length: 256 },
  (_, i) => (i / 255) ** 2.2,
);

/** 0 before `from`, 1 after `to`, and a soft way between. */
export const smooth = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Calls `each(i, x, y)` for every pixel. */
export function everyPixel(width, height, each) {
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i++) each(i, x, y);
}

export const open = (pixels, width, height, channels) =>
  sharp(pixels, { raw: { width, height, channels } });

/** One channel of a picture, blurred as a lens would. */
export const blurred = (grey, width, height, sigma) =>
  open(grey, width, height, 1).blur(sigma).extractChannel(0).raw().toBuffer();
