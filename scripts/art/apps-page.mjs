// Makes the pictures of the Mobile apps page (spec 0023.3, AC-M13) from
// finished masters: `npm run art:apps`, or `npm run art:apps -- garage` for
// the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts, which also says where the lamp, the door and the screen
// lie. After a change to a scene's camera, measure those again.

import {
  garagePictures,
  partNames,
  partPictures,
  phonePicture,
  pictureBudgets,
} from "../../src/components/services/mobile-apps/pictures.ts";
import { cutOut, fadeOut, runJobs, writePicture } from "./page-art.mjs";

/** The grounds the pictures end in: the page's two, and the sample's tile. */
const DARK = [0x0e, 0x1f, 0x21];
const LIGHT = [0xf5, 0xf3, 0xef];
const TILE = [0xff, 0xe1, 0xd6];
const YARD_BAND = 0.03;
const TILE_BAND = 0.045;

const garage = (name, master, theme, ground) => ({
  name: `garage-${name}`,
  masters: [`${master}-${theme}`],
  make: async () => {
    const { small, large } = garagePictures[name];
    for (const [picture, budget] of [
      [small, pictureBudgets.garageSmall],
      [large, pictureBudgets.garageLarge],
    ]) {
      const size = picture.avif;
      const pixels = await fadeOut(master, theme, size, ground, YARD_BAND);
      await writePicture(picture, pixels, 4, budget);
    }
  },
});

const phone = {
  name: "phone",
  masters: ["phone-dark", "phone-black-dark"],
  make: async () => {
    const { width, height } = phonePicture.avif;
    const pixels = await cutOut("phone", "phone-black", width, height);
    await writePicture(phonePicture, pixels, 4, pictureBudgets.phone);
  },
};

const part = (name) => ({
  name,
  masters: [`${name}-light`],
  make: async () => {
    const picture = partPictures[name];
    const pixels = await fadeOut(name, "light", picture.avif, TILE, TILE_BAND);
    await writePicture(picture, pixels, 4, pictureBudgets.part);
  },
});

await runJobs("apps", [
  garage("light", "garage", "light", LIGHT),
  garage("dark", "garage", "dark", DARK),
  garage("off", "garage-off", "dark", DARK),
  phone,
  ...partNames.map(part),
]);
