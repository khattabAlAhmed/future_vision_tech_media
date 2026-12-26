// Makes the pictures of the AI agents page (spec 0023.4, AC-A13) from finished
// masters: `npm run art:agents`, or `npm run art:agents -- lamp` for the ones
// whose name holds that word. Sizes, names and weights are in the page's
// pictures.ts, which also says where things lie. After a change to a scene's
// frame, measure those again.

import sharp from "sharp";

import {
  boardPictures,
  deskPictures,
  lampPictures,
  paperPictures,
  pendantPictures,
  pictureBudgets,
} from "../../src/components/services/ai-agents/pictures.ts";
import { cutOut, runJobs, writePicture } from "./page-art.mjs";

/**
 * The shadow a lamp part throws: its shape alone, soft and small. `soft` is a
 * share of the part's width.
 */
async function shadowOf(pixels, { width, height }, shadow, soft) {
  const size = shadow.avif;
  const shape = await sharp(pixels, { raw: { width, height, channels: 4 } })
    .extractChannel(3)
    .toColourspace("b-w")
    .blur((width * soft) / 2)
    .resize(size.width, size.height)
    .raw()
    .toBuffer();
  const out = Buffer.alloc(shape.length * 4);
  shape.forEach((solid, i) => {
    out[i * 4 + 3] = solid;
  });
  return out;
}

/** `black` names the twin when two pictures share one shape. */
const cut = (name, picture, { black = name, soft = 0 } = {}) => ({
  name,
  masters: [`${name}-dark`, `${black}-black-dark`],
  make: async () => {
    const size = picture.avif;
    const { width, height } = size;
    const twin = `${black}-black`;
    const pixels = await cutOut(name, twin, width, height, { crisp: true });
    await writePicture(picture, pixels, 4, pictureBudgets.piece);
    if (!soft) return;
    const { shadow } = picture;
    const shade = await shadowOf(pixels, size, shadow, soft);
    await writePicture(shadow, shade, 4, pictureBudgets.shadow);
  },
});

const { base, arm, forearm, head } = lampPictures;
const { tape, tray, bell } = deskPictures;
const { jack, plug } = boardPictures;

await runJobs("agents", [
  cut("lamp-base", base, { soft: 0.03 }),
  cut("lamp-arm", arm, { soft: 0.02 }),
  cut("lamp-forearm", forearm, { soft: 0.02 }),
  cut("lamp-head", head, { soft: 0.03 }),
  cut("lamp-head-off", head.off, { black: "lamp-head" }),
  ...Object.entries(paperPictures).map(([name, picture]) =>
    cut(`doc-${name}`, picture),
  ),
  cut("tape", tape),
  cut("tray", tray),
  cut("bell", bell),
  cut("jack", jack),
  cut("jack-lit", jack.lit, { black: "jack" }),
  cut("plug", plug),
  cut("pendant-on", pendantPictures.on),
  cut("pendant-off", pendantPictures.off, { black: "pendant-on" }),
]);
