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

import sharp from "sharp";

import { turnBlack, turnFrom, turnSteps } from "../../art/pieces.mjs";
import {
  frontPicture,
  pictureBudgets,
  samplePictures,
  shadowPicture,
  turnPictures,
  turnSheet,
} from "../../src/components/services/web-development/pictures.ts";
import {
  cutOut,
  readMaster,
  runJobs,
  write,
  writePicture,
} from "./page-art.mjs";

/** The shadow is the V's own shape, softened, in the darkest ink. */
const SHADOW = { blur: 9, color: [0x04, 0x0d, 0x0e] };

/** A whole sheet takes half a minute to write, so it starts near its limit. */
const sheetBest = 58;

const front = `front-${turnFrom.en}`;
const frontBlack = `front-${turnFrom.en + turnBlack}`;

async function makeFront() {
  const pixels = await cutOut(front, frontBlack, frontPicture.avif.width);
  await writePicture(frontPicture, pixels, 4, pictureBudgets.front);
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
  await writePicture(shadowPicture, shadow, 4, pictureBudgets.shadow);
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
    await writePicture(size, pixels, 3, budget);
  }
}

await runJobs("web", [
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
]);
