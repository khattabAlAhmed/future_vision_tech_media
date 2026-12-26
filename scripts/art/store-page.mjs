// Makes the pictures of the Online stores page (spec 0023.2, AC-S11) from
// finished masters: `npm run art:store`, or `npm run art:store -- scale` for
// the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts, which also says where the solid parts lie. After a
// change to a scene's camera, measure those again.

import {
  goodNames,
  goodPictures,
  pictureBudgets,
  pieces,
  scalePictures,
  weightPictures,
} from "../../src/components/services/online-stores/pictures.ts";
import { cutOut, fadeOut, runJobs, writePicture } from "./page-art.mjs";

/** The shelf card a product stands on, and how much of its edge fades. */
const CARD = [0xbf, 0xe0, 0xe4];
const CARD_BAND = 0.05;

const good = (name) => ({
  name,
  masters: [`${name}-light`],
  make: async () => {
    const picture = goodPictures[name];
    const pixels = await fadeOut(name, "light", picture.avif, CARD, CARD_BAND);
    await writePicture(picture, pixels, 4, pictureBudgets.good);
  },
});

const cut = (name, picture, master, black, budget) => ({
  name,
  masters: [`${master}-dark`, `${black}-dark`],
  make: async () => {
    const { width, height } = picture.avif;
    const pixels = await cutOut(master, black, width, height);
    await writePicture(picture, pixels, 4, budget);
  },
});

const { piece, scale } = pictureBudgets;

await runJobs("store", [
  ...goodNames.map(good),
  ...Object.entries(pieces).map(([name, picture]) =>
    cut(`${name}-cut`, picture, `${name}-cut`, `${name}-black`, piece),
  ),
  ...Object.entries(scalePictures).map(([name, picture]) =>
    cut(`scale-${name}`, picture, name, `${name}-black`, scale),
  ),
  ...Object.entries(weightPictures).map(([name, picture]) =>
    cut(
      `weight-${name}`,
      picture,
      `weight-${name}`,
      `weight-${name}-black`,
      piece,
    ),
  ),
]);
