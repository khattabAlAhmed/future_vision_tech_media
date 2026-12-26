// Makes the pictures of the Custom systems page (spec 0023.5, AC-C12) from
// finished masters: `npm run art:systems`, or `npm run art:systems -- plate`
// for the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts; the places on the machine are in art/machine-layout.mjs.

import sharp from "sharp";

import {
  consolePictures,
  dialPictures,
  machinePictures,
  pictureBudgets,
  platePictures,
  rollerPicture,
  shutterPictures,
  stripPictures,
} from "../../src/components/services/custom-systems/pictures.ts";
import { readMaster, runJobs, writePicture } from "./page-art.mjs";

const toLight = (value) => (value / 255) ** 2.2;
const toByte = (light) =>
  Math.round(255 * Math.min(1, Math.max(0, light)) ** (1 / 2.2));

/** How much of the white board's light is left at a pixel, away from any shadow. */
function boardLight({ data, width, height }) {
  const border = [
    ...Array.from({ length: height }, (_, y) => y * width),
    ...Array.from({ length: width }, (_, x) => x),
  ].map((i) => toLight(data[i * 3 + 1]));
  return border.toSorted((a, b) => a - b)[Math.floor(border.length / 2)];
}

/**
 * A thing on nothing, with the shadow it throws on what it will stand on. The
 * black twin says how solid each pixel is, the white board how much light is
 * left behind it. `strength` is how dark the shadow gets, 0 for none. The sums
 * are done in light, not in bytes: the glass and the soft edges need it.
 */
async function cutWithShadow(name, black, strength) {
  const { data, width, height } = await readMaster(name);
  const twin = await readMaster(`${black}-black`);
  const board = strength ? await readMaster(`${name}-board`) : null;
  const bare = board ? boardLight(board) : 0;
  const ground = [0, 1, 2].map((c) => toLight(data[c]));
  const white = toLight(twin.data[1]);
  const pixels = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const dark = 1 - Math.min(1, toLight(twin.data[i * 3 + 1]) / white);
    // Grain on the ground is gone and the inside is quite solid.
    const solid = Math.min(1, Math.max(0, (dark - 0.022) / 0.966));
    let through = 1 - solid;
    if (board) {
      const x = i % width;
      const y = Math.floor(i / width);
      const near = Math.min(x, y, width - 1 - x, height - 1 - y);
      const edge = Math.min(1, near / (0.045 * Math.max(width, height)));
      const seen = Math.min(1, toLight(board.data[i * 3 + 1]) / bare);
      // The light behind the solid part, where some of it shows.
      const free = through > 0.02 ? Math.min(1, (seen / through) * 1.03) : 1;
      // It fades before the border, so the picture has no visible box.
      through *= 1 - (1 - free) * strength * edge * edge * (3 - 2 * edge);
    }
    const alpha = 1 - through;
    if (alpha < 0.008) continue;
    for (let c = 0; c < 3; c++)
      pixels[i * 4 + c] = toByte(
        (toLight(data[i * 3 + c]) - ground[c] * (1 - solid)) / alpha,
      );
    pixels[i * 4 + 3] = Math.round(alpha * 255);
  }
  return { pixels, width, height };
}

/** `black` names the twin when several pictures share one shape. */
const cut = (
  name,
  picture,
  { black = name, shadow = 0, budget = pictureBudgets.piece } = {},
) => ({
  name,
  masters: [
    `${name}-dark`,
    `${black}-black-dark`,
    ...(shadow ? [`${name}-board-dark`] : []),
  ],
  make: async () => {
    const master = await cutWithShadow(name, black, shadow);
    const { width, height } = picture.avif;
    const pixels = await sharp(master.pixels, {
      raw: { width: master.width, height: master.height, channels: 4 },
    })
      .resize(width, height, { kernel: "lanczos3", fit: "fill" })
      .raw()
      .toBuffer();
    await writePicture(picture, pixels, 4, budget);
  },
});

/** The slats fill their picture, so there is nothing to cut. */
const slats = {
  name: "shutter",
  masters: ["shutter-dark"],
  make: async () => {
    const { data, width, height } = await readMaster("shutter");
    const size = shutterPictures.slats.avif;
    const pixels = await sharp(data, { raw: { width, height, channels: 3 } })
      .resize(size.width, size.height, { kernel: "lanczos3", fit: "fill" })
      .raw()
      .toBuffer();
    await writePicture(shutterPictures.slats, pixels, 3, pictureBudgets.piece);
  },
};

const large = { budget: pictureBudgets.large };
const { lock, key, button, slot } = consolePictures;

await runJobs("systems", [
  cut("machine", machinePictures.wide, large),
  cut("machine-tall", machinePictures.tall, large),
  ...Object.entries(platePictures).flatMap(([color, { wide, tall }]) => [
    cut(`plate-${color}`, wide, { black: "plate" }),
    cut(`plate-tall-${color}`, tall, { black: "plate-tall" }),
  ]),
  cut("plate-strip", stripPictures.wide),
  cut("plate-tall-strip", stripPictures.tall),
  slats,
  cut("shutter-foot", shutterPictures.foot),
  cut("lock", lock, { shadow: 0.85 }),
  cut("key", key, { shadow: 0.85 }),
  cut("button-up", button.up, { shadow: 0.8 }),
  cut("button-down", button.down, { shadow: 0.8 }),
  cut("slot", slot, { shadow: 0.8 }),
  cut("roller", rollerPicture),
  cut("dial", dialPictures.dial, large),
  cut("needle", dialPictures.needle, { shadow: 0.45 }),
]);
