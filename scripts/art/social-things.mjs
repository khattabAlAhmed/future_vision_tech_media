// The finished pictures of the Social media page (spec 0023.8) that are not the
// house: the posts of the shop and their small copies, the letter boxes, the
// cut open house of the steps, and the seal. Used by social-page.mjs.

import {
  boxNames,
  boxPictures,
  pictureBudgets,
  postNames,
  postPictures,
  sealPicture,
  stairPicture,
  thumbsPicture,
} from "../../src/components/services/social-media/pictures.ts";
import { byteOf } from "./in-light.mjs";
import {
  checkWeight,
  readMaster,
  write,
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

const channels = [0, 1, 2];
/** How bright a colour looks, near enough for what this file asks. */
const greyOf = ([r, g, b]) => r * 0.4 + g * 0.5 + b * 0.1;

/**
 * How each post is finished: its light, how far dark and bright stand apart,
 * its colour, its warmth, and how dark its corners are.
 */
const grades = {
  box: { light: 1.2, contrast: 1.2, colour: 1.04, corners: 0.15 },
  almonds: { light: 1.6, contrast: 1.45, colour: 1.02, corners: 0.3 },
  tray: { light: 1.25, contrast: 1.35, colour: 1.06, corners: 0.2 },
  tea: { light: 1.05, contrast: 1.35, colour: 1.08, corners: 0.15 },
  pot: { light: 1.35, contrast: 1.3, colour: 1.04, warm: 1.03, corners: 0.25 },
  coffee: { light: 1.35, contrast: 1.35, colour: 1.02, corners: 0.3 },
  lantern: { light: 1.02, contrast: 1.65, colour: 1.1, corners: 0.3 },
  gifts: { light: 1.08, contrast: 1.2, colour: 1.04, corners: 0.06 },
  cut: { light: 0.98, contrast: 1.4, colour: 1.06, corners: 0.15 },
  scale: { light: 1.12, contrast: 1.25, colour: 1.04, corners: 0.12 },
  jar: { light: 1.12, contrast: 1.3, colour: 1.02, corners: 0.05 },
  table: { light: 1.3, contrast: 1.3, colour: 1.02, corners: 0.3 },
};

/** Where the small copy is cut from: its middle, and its side as a share of the width. */
const thumbs = {
  box: [0.5, 0.58, 0.9],
  almonds: [0.42, 0.55, 0.8],
  tray: [0.52, 0.42, 0.8],
  tea: [0.45, 0.56, 0.85],
  pot: [0.5, 0.5, 0.85],
  coffee: [0.55, 0.5, 0.9],
  lantern: [0.4, 0.55, 0.8],
  gifts: [0.52, 0.55, 0.85],
  cut: [0.42, 0.6, 0.8],
  scale: [0.5, 0.5, 1],
  jar: [0.34, 0.62, 0.68],
  table: [0.55, 0.55, 0.85],
};

/**
 * The edge of the jar's floor shows again in its front glass, as one dark line
 * a hair wide that reads as a crack. It is filled from the rows round it.
 */
function withoutCrack(pixels, width) {
  const from = Buffer.from(pixels);
  const at = (x, y, c) => (y * width + x) * 3 + c;
  const green = (x, y) => from[at(x, y, 1)];
  for (let x = 38; x < 446; x++) {
    const side = Math.min(1, Math.abs(x - 241) / 197);
    const middle = Math.round(368 + 6 * Math.sqrt(1 - side * side));
    let line = { y: 0, depth: 0 };
    for (let y = middle - 2; y <= middle + 2; y++) {
      const round = Math.min(green(x, y - 3), green(x, y + 3));
      const depth = round - green(x, y);
      if (depth > line.depth) line = { y, depth };
    }
    if (line.depth < 9) continue;
    for (let y = line.y - 2; y <= line.y + 2; y++)
      for (const c of channels) {
        const above = from[at(x, line.y - 3, c)];
        const below = from[at(x, line.y + 3, c)];
        const share = (y - line.y + 3) / 6;
        pixels[at(x, y, c)] = Math.round(above + (below - above) * share);
      }
  }
}

/** One post in its finished colours. */
async function gradedPost(name) {
  const { width, height } = postPictures[name].avif;
  const { light, contrast, colour, corners, warm = 1 } = grades[name];
  const master = await readMaster(`shop-${name}`);
  const pixels = await open(master.data, master.width, master.height, 3)
    .resize(width, height)
    .raw()
    .toBuffer();
  if (name === "jar") withoutCrack(pixels, width);
  const lamp = [light * warm, light, light / warm];
  everyPixel(width, height, (i, px, py) => {
    const [x, y] = [px / width - 0.5, py / height - 0.5];
    const corner = Math.min(1, (x * x * 1.4 + y * y * 1.2) * 1.6);
    const color = channels.map((c) => {
      const own = lightOf[pixels[i * 3 + c]] * lamp[c] * (1 - corners * corner);
      // Very bright parts bend instead of being cut off.
      const bent = own > 0.7 ? 1 - 0.09 / (own - 0.4) : own;
      const seen = Math.max(bent, 0) ** (1 / 2.2);
      const steep = seen * seen * (3 - 2 * seen);
      return seen + (steep - seen) * (contrast - 1);
    });
    const grey = color[0] * 0.3 + color[1] * 0.59 + color[2] * 0.11;
    for (const c of channels) {
      const value = 255 * (grey + (color[c] - grey) * colour);
      pixels[i * 3 + c] = Math.max(0, Math.min(255, Math.round(value)));
    }
  });
  return open(pixels, width, height, 3)
    .sharpen({ sigma: 0.6, m1: 0.4, m2: 1.2 })
    .raw()
    .toBuffer();
}

/** Crumbs and stone weigh a lot and hide a low quality well, so the WebP may go low. */
export async function writePost(name) {
  const pixels = await gradedPost(name);
  const { avif, webp } = postPictures[name];
  await write(avif, pixels, 3, pictureBudgets.post);
  await write(webp, pixels, 3, pictureBudgets.post, 88, 40);
}

/** All posts, small, square and a little brighter, side by side. */
export async function writeThumbs() {
  const { width, height } = thumbsPicture.webp;
  const contrast = 1.12;
  const cells = await Promise.all(
    postNames.map(async (name) => {
      const post = postPictures[name].avif;
      const [x, y, share] = thumbs[name];
      const side = Math.round(share * post.width);
      const from = (middle, length) =>
        Math.min(
          length - side,
          Math.max(0, Math.round(middle * length - side / 2)),
        );
      return open(await gradedPost(name), post.width, post.height, 3)
        .extract({
          left: from(x, post.width),
          top: from(y, post.height),
          width: side,
          height: side,
        })
        .resize(height, height)
        .modulate({ saturation: 1.12 })
        .linear(1.2 * contrast, 128 * (1 - contrast) * 0.7)
        .sharpen({ sigma: 0.7 })
        .raw()
        .toBuffer();
    }),
  );
  const row = Buffer.alloc(width * height * 3);
  cells.forEach((cell, i) => {
    for (let y = 0; y < height; y++)
      cell.copy(
        row,
        (y * width + i * height) * 3,
        y * height * 3,
        (y + 1) * height * 3,
      );
  });
  await writePicture(thumbsPicture, row, 3, pictureBudgets.thumbs, {
    avif: 74,
    webp: 88,
  });
}

/**
 * How far apart the boxes stand, as a share of the width, and the little pane
 * in the front of each: its left, then its top, its width and its height.
 */
const walls = {
  wide: { apart: 2.75 / 9.6, pane: { top: 0.4731, w: 0.0587, h: 0.1346 } },
  phone: { apart: 2.06 / 6.3, pane: { top: 0.46, w: 0.0872, h: 0.18 } },
};
const panes = {
  wide: { us: 0.1831, you: 0.47, hide: 0.7594 },
  phone: { us: 0.1295, you: 0.4564, hide: 0.7833 },
};

const NO_LIGHT = [0, 0, 0];
/** The page round the wall, as light. */
const PAGE = [8, 18, 19].map((byte) => lightOf[byte]);

/** The wall with its boxes. It goes over into the page at its top and its sides. */
function wallOnPage(pixels, width, height) {
  const night = [0.94, 0.97, 1.08];
  const wall = Buffer.alloc(pixels.length);
  everyPixel(width, height, (i, x, y) => {
    const side = Math.min(x, width - 1 - x) / width;
    const share =
      smooth(0, 0.3, (y - 2) / height) * (0.35 + 0.65 * smooth(0, 0.1, side));
    for (const c of channels) {
      const own = 1.25 * lightOf[pixels[i * 3 + c]] ** 1.28 * night[c];
      const light = PAGE[c] * (1 - share) + (own + PAGE[c] * 0.4) * share;
      wall[i * 3 + c] = byteOf(light);
    }
  });
  return wall;
}

/**
 * The light of one box alone, to add to the wall. On the brass it is what was
 * drawn for the middle box, moved to this one. On the wall it is a halo that is
 * quite black well before the picture ends.
 */
function boxLight(view, name, wall, lit) {
  const { width, height } = boxPictures[view].avif;
  const [boxLeft, boxTop, boxWidth, boxHeight] =
    boxPictures[view].boxes[name].box;
  const { apart, pane } = walls[view];
  const left = boxLeft * width;
  const top = boxTop * height;
  const size = boxWidth * width;
  const [right, bottom] = [left + size, top + boxHeight * height];
  const lampX = (panes[view][name] + pane.w / 2) * width;
  const lampY = (pane.top + pane.h * 0.55) * height;
  // The lens sees the outer boxes a little further out than they stand.
  const moved =
    (boxNames.indexOf(name) - 1) * Math.round(apart * width * 1.0085);
  const reach = {
    left: Math.min(lampX - 6, size * 1.02),
    right: Math.min(width - lampX - 6, size * 1.02),
    up: Math.min(lampY - 6, size * 0.98),
    down: Math.min(height - lampY - 6, size * 0.82),
  };
  const colorAt = (i, x, y) => {
    const outside = Math.max(left - x, x - right, top - y, y - bottom);
    const across = (x - lampX) / (x < lampX ? reach.left : reach.right);
    const down = (y - lampY) / (y < lampY ? reach.up : reach.down);
    const far = Math.min(1, across * across + down * down);

    const from = (i - moved) * 3;
    const dim = 1 - 0.6 * smooth(-size * 0.1, 0, outside);
    const brass =
      outside < 1
        ? channels.map((c) => lightOf[lit[from + c]] * dim)
        : NO_LIGHT;
    if (outside <= -1)
      return brass.map(
        (v) => v * (0.25 + 0.75 * Math.min(1, (1 - far) ** 2 * 2.2)),
      );
    const edge = smooth(-1, 1, outside);
    const seen = greyOf(channels.map((c) => lightOf[wall[i * 3 + c]]));
    const near = edge * (0.35 + 0.65 * smooth(0, size * 0.06, outside));
    const halo = seen * 2 * (1 - far) ** 5 * near;
    return [1.5, 0.82, 0.34].map(
      (warm, c) => brass[c] * (1 - edge) + halo * warm,
    );
  };
  const pixels = Buffer.alloc(width * height * 3);
  everyPixel(width, height, (i, x, y) => {
    let color = colorAt(i, x, y);
    if (name === "hide") {
      // The box of what is hidden has a cold light.
      const grey = color[0] * 0.45 + color[1] * 0.45 + color[2] * 0.1;
      color = [grey * 0.62, grey * 0.92, grey * 1.02];
    }
    const black = smooth(0, 0.00004, greyOf(color));
    for (const c of channels) pixels[i * 3 + c] = byteOf(color[c] * black);
  });
  return pixels;
}

/** The letter boxes, and the light of each. */
export async function writeBoxes(view) {
  const picture = boxPictures[view];
  const { data, width, height } = await readMaster(`letterboxes-${view}`);
  const { data: lit } = await readMaster(`letterboxes-${view}-lit`);
  const lights = Object.values(picture.lit);
  const wall = wallOnPage(data, width, height);
  const start = { avif: 66, webp: 86 };
  await writePicture(picture, wall, 3, pictureBudgets.boxes[view], start);
  for (const name of boxNames)
    await writeLayer(
      picture.lit[name],
      boxLight(view, name, data, lit),
      3,
      86,
      true,
    );
  for (const file of [picture.avif, picture.webp])
    checkWeight(
      `the letter boxes, ${view}`,
      [file, ...lights],
      pictureBudgets.boxes[view],
    );
}

/** How much of a pixel the thing covers, from its outline: white on black. */
const solidIn = (outline, i) => Math.min(1, lightOf[outline[i * 3]] / 0.66);

/** The rooms of the cut open house, in pixels. */
const rooms = stairPicture.floors.map(([left, top, w, h]) => {
  const { width, height } = stairPicture.avif;
  return {
    left: Math.round(left * width),
    right: Math.round((left + w) * width),
    top: Math.round(top * height),
    bottom: Math.round((top + h) * height),
  };
});

/**
 * The cut open house at rest. Its rooms are in the evening: darker and a little
 * cooler than the walls, so one lamp is seen at once.
 */
function restingHouse(drawn, outline, width, height) {
  const pixels = Buffer.alloc(width * height * 4);
  everyPixel(width, height, (i, x, y) => {
    const solid = solidIn(outline, i);
    const inside = ({ left, right, top, bottom }) =>
      smooth(-3, 3, Math.min(x - left, right - x, y - top, bottom - y));
    const night = Math.max(...rooms.map(inside));
    const dim = [0.46, 0.42, 0.36].map((share) => 0.86 - share * night);
    if (solid > 0.01)
      for (const c of channels)
        pixels[i * 4 + c] = byteOf(
          (lightOf[drawn[i * 3 + c]] * dim[c]) / Math.max(solid, 0.15),
        );
    pixels[i * 4 + 3] = Math.round(solid * 255);
  });
  return pixels;
}

/** The lamp of one floor, as strong as the others, and nearly gone two rooms on. */
function floorLight(lit, outline, width, height, { top, bottom }) {
  let sum = 0;
  let count = 0;
  for (let y = top + 20; y < bottom - 8; y++)
    for (let x = 90; x < 435; x++, count++)
      sum += Math.min(lightOf[lit[(y * width + x) * 3]], 0.5);
  const gain = (0.27 * count) / sum;
  const pixels = Buffer.alloc(width * height * 3);
  everyPixel(width, height, (i, _, y) => {
    if (outline[i * 3] <= 40) return;
    const far = Math.max(top - y, y - bottom, 0);
    const keep = gain * (1 - smooth(4, 60, far) * 0.75);
    for (const c of channels) {
      const light = Math.max(0, lightOf[lit[i * 3 + c]] * keep - 0.0006);
      const over = light - 0.5;
      pixels[i * 3 + c] = byteOf(
        over < 0 ? light : 0.5 + 0.46 * (1 - Math.exp(-over / 0.46)),
      );
    }
  });
  return pixels;
}

/** The cut open house, and the lamp of each floor. */
export async function writeStair() {
  const { data, width, height } = await readMaster("stair");
  const { data: outline } = await readMaster("stair-outline");
  const house = restingHouse(data, outline, width, height);
  const { stair } = pictureBudgets;
  await writePicture(stairPicture, house, 4, stair, { avif: 66, webp: 84 });
  for (const [i, room] of rooms.entries()) {
    const { data: lit } = await readMaster(`stair-${i + 1}`);
    const light = floorLight(lit, outline, width, height, room);
    await writeLayer(stairPicture.lit[i], light, 3, 80, true);
  }
  for (const file of [stairPicture.avif, stairPicture.webp])
    checkWeight("the cut open house", [file, ...stairPicture.lit], stair);
}

/** The wax on nothing, with two shadows under it: one close, one wide. */
export async function writeSeal() {
  const { data, width: size } = await readMaster("seal");
  const { data: outline } = await readMaster("seal-outline");
  const room = 20;
  const full = size + room * 2;
  const wax = Buffer.alloc(full * full * 4);
  const shape = Buffer.alloc(full * full);
  everyPixel(size, size, (i, x, y) => {
    const to = (y + room) * full + x + room;
    const solid = solidIn(outline, i);
    if (solid > 0.01)
      for (const c of channels) {
        const own = lightOf[data[i * 3 + c]] / Math.max(solid, 0.2);
        wax[to * 4 + c] = byteOf(1.22 * own ** 1.22);
      }
    shape[to] = Math.round(solid * 255);
    wax[to * 4 + 3] = shape[to];
  });
  const shadow = async (right, down, sigma, dark) => {
    const moved = Buffer.alloc(shape.length);
    everyPixel(full, full, (i, x, y) => {
      if (x >= right && y >= down) moved[i] = shape[i - down * full - right];
    });
    const soft = await blurred(moved, full, full, sigma);
    const pixels = Buffer.alloc(full * full * 4);
    soft.forEach((value, i) => pixels.set([40, 10, 6, value * dark], i * 4));
    return pixels;
  };
  const raw = { width: full, height: full, channels: 4 };
  const together = await open(await shadow(10, 12, 8, 0.55), full, full, 4)
    .composite([
      { input: await shadow(22, 26, 24, 0.32), raw },
      { input: wax, raw },
    ])
    .raw()
    .toBuffer();
  const { width, height } = sealPicture.avif;
  const small = await open(together, full, full, 4)
    .resize(width, height)
    .raw()
    .toBuffer();
  await writePicture(sealPicture, small, 4, pictureBudgets.small, {
    avif: 74,
    webp: 88,
  });
}
