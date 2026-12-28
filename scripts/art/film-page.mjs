// Makes the pictures of the Photography and video page (spec 0023.7, AC-V14)
// from finished masters: `npm run art:film`, or `npm run art:film -- shot-2`
// for the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts. The rooftop and the shots pass through art/film/ first
// (art/README.md, The film). The stage's first frame and the four looks are
// made by film-stills.mjs, not here.

import { readFileSync } from "node:fs";

import sharp from "sharp";

import {
  gatePictures,
  lenses,
  lensNames,
  pictureBudgets,
  planPictures,
  shotPictures,
} from "../../src/components/services/video-production/pictures.ts";
import { filmStrip } from "./film-strip.mjs";
import { cutInLight, shrink, toBytes } from "./in-light.mjs";
import {
  checkSource,
  checkWeight,
  MASTERS,
  runJobs,
  Stop,
  write,
  writeLayer,
  writePicture,
} from "./page-art.mjs";

const KB = 1024;
/** The names in a file's address: "/art/film/base-24.webp" is "base-24". */
const nameOf = ({ src }) =>
  src
    .split("/")
    .pop()
    .replace(/\.\w+$/, "");

/** A picture from art/film/, once each scene in it is known to be as it is now. */
async function readFilm(target) {
  const name = nameOf(target);
  const file = `${MASTERS}film/${name}`;
  const { madeFrom } = JSON.parse(readFileSync(`${file}.json`, "utf8"));
  for (const [piece, source] of Object.entries(madeFrom))
    checkSource(piece, source);
  const { data, info } = await sharp(`${file}.png`)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== target.width || info.height !== target.height)
    throw new Stop(`${name} is ${info.width} by ${info.height} in art/film/`);
  return data;
}

/**
 * What brings a layer back to its real light is measured when it is made. A
 * new render moves the last digit, which nobody can see.
 */
function checkGains(lens) {
  const said = lenses[lens].gain;
  const gains = JSON.parse(readFileSync(`${MASTERS}film/gains.json`, "utf8"));
  const { base, lamp } = gains[lens];
  const far = (a, b) => Math.abs(a / b - 1) > 0.001;
  if (far(base, said.base) || far(lamp, said.lamp))
    throw new Stop(
      `pictures.ts has another gain for lens ${lens}: it is { base: ${base}, lamp: ${lamp} }`,
    );
}

/** The phone's pictures are smaller and need less than the page allows them. */
const room = { wide: pictureBudgets.live.wide, phone: 170 * KB };

/** All of one lens in the best quality that fits. The dusk gets a little more of it. */
async function writeLens(lens, view) {
  const { base, lamps } = lenses[lens][view];
  const dusk = await readFilm(base);
  const lights = await Promise.all(lamps.map(readFilm));
  for (let quality = 92; quality > 60; quality -= 2) {
    const sizes = [
      await writeLayer(base, dusk, 3, Math.min(quality + 6, 93)),
      await writeLayer(lamps[0], lights[0], 3, quality),
      await writeLayer(lamps[1], lights[1], 3, quality),
    ];
    if (sizes.reduce((sum, size) => sum + size, 0) <= room[view]) break;
  }
  checkWeight(
    `lens ${lens}, ${view}`,
    [base, ...lamps],
    pictureBudgets.live[view],
  );
}

const filmJob = (name, targets, make) => ({
  name,
  masters: targets.map((target) => `film/${nameOf(target)}`),
  make,
});
const lensJob = (lens) =>
  filmJob(
    `lens-${lens}`,
    ["wide", "phone"].flatMap((view) => [
      lenses[lens][view].base,
      ...lenses[lens][view].lamps,
    ]),
    async () => {
      checkGains(lens);
      await writeLens(lens, "wide");
      await writeLens(lens, "phone");
    },
  );

/**
 * One state of a shot. Few browsers still ask for the WebP, so it may weigh
 * less than the page allows: `webp` is its limit. Film grain and pencil weigh a
 * lot and hide a low quality well, so it may go lower than other pictures.
 */
const shotJob = (picture, webp) =>
  filmJob(nameOf(picture.avif), [picture.avif], async () => {
    const pixels = await readFilm(picture.avif);
    await write(picture.avif, pixels, 3, pictureBudgets.shot, 74);
    await write(picture.webp, pixels, 3, webp, 88, 50);
  });

/** Metal and thin lines on nothing show every flaw, so these start high. */
const start = { avif: 74, webp: 90 };
const cut = (name, master, picture) => ({
  name,
  masters: [`${master}-dark`, `${master}-black-dark`],
  make: async () => {
    const { width, height } = picture.avif;
    const small = shrink(await cutInLight(master), width, height);
    const pixels = await toBytes(small, true);
    await writePicture(picture, pixels, 4, pictureBudgets.piece, start);
  },
});

/** Lies under the lamp on the plan: its shape, blurred, and gone at the edges. */
const SHADOW = { color: [0, 5, 6], blur: 6.5, dark: 0.72, edge: 14 };
const shadow = {
  name: "lamp-shadow",
  masters: ["film-lamp-dark", "film-lamp-black-dark"],
  make: async () => {
    const { width, height } = planPictures.shadow.avif;
    const lamp = shrink(await cutInLight("film-lamp"), width, height);
    const shape = Uint8Array.from(
      { length: width * height },
      (_, i) => 255 * lamp.pixels[i * 4 + 3],
    );
    const soft = await sharp(shape, { raw: { width, height, channels: 1 } })
      .blur(SHADOW.blur)
      .extractChannel(0)
      .raw()
      .toBuffer();
    const pixels = Buffer.alloc(width * height * 4);
    soft.forEach((value, i) => {
      const [x, y] = [i % width, Math.floor(i / width)];
      const edge = Math.min(x, y, width - 1 - x, height - 1 - y);
      const near = Math.min(1, edge / SHADOW.edge);
      pixels.set([...SHADOW.color, value * SHADOW.dark * near], i * 4);
    });
    await writePicture(planPictures.shadow, pixels, 4, pictureBudgets.piece, {
      avif: 74,
      webp: 70,
    });
  },
};

const strip = {
  name: "strip",
  masters: [],
  make: async () => {
    const { width, height } = gatePictures.strip.avif;
    const pixels = await toBytes(filmStrip(width, height));
    const { piece } = pictureBudgets;
    await writePicture(gatePictures.strip, pixels, 4, piece, start);
  },
};

await runJobs("film", [
  ...lensNames.map(lensJob),
  ...shotPictures.flatMap((shot, i) => [
    shotJob(shot.draw, 66 * KB),
    shotJob(shot.flat, 70 * KB),
    shotJob(shot.final, (i === 0 ? 95 : 78) * KB),
    ...("later" in shot ? [shotJob(shot.later, 95 * KB)] : []),
  ]),
  cut("plan", "light-plan", planPictures.plan),
  cut("lamp", "film-lamp", planPictures.lamp),
  shadow,
  cut("gate", "film-gate", gatePictures.gate),
  strip,
]);
