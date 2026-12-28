// Makes the pictures of the Brand identity page (spec 0023.6, AC-B12) from
// finished masters: `npm run art:identity`, or `npm run art:identity -- fan`
// for the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts; the places in the room are in art/room-layout.mjs. The
// stills of the finished room are made by identity-stills.mjs, not here.

import { cornersOf, moonBox, things } from "../../art/room-layout.mjs";
import {
  fanPictures,
  glassPicture,
  pictureBudgets,
  roomViews,
  windowNames,
} from "../../src/components/services/brand-identity/pictures.ts";
import { withGlare } from "./glare.mjs";
import {
  byteOf,
  cutInLight,
  readInLight,
  shrink,
  toBytes,
} from "./in-light.mjs";
import {
  checkWeight,
  readMaster,
  runJobs,
  Stop,
  writeLayer,
  writePicture,
} from "./page-art.mjs";

/** How good each layer is kept. Eyes forgive more in the colours than in the light. */
const quality = {
  wide: { base: 94, tint: 86, light: 91 },
  phone: { base: 94, tint: 86, light: 87 },
};
/** The wide room is 100 pixels to a unit, the phone's 99. */
const scale = { wide: 1, phone: 1.015 };

/** The page lays its prints on these places, so they must be where they were drawn. */
function checkPlaces(view) {
  const room = roomViews[view];
  const { sign, card, box } = things;
  const moved = Object.entries({
    sign: cornersOf(view, sign),
    card: cornersOf(view, card),
    boxFront: cornersOf(view, box),
    boxSide: cornersOf(view, box, true),
    window: moonBox(view),
  }).filter(([name, places]) => {
    const said = room[name].flat();
    return places.flat().some((value, i) => Math.abs(value - said[i]) > 1e-4);
  });
  if (moved.length)
    throw new Stop(
      `pictures.ts has another place for ${moved.map(([name, places]) => `${name}: ${JSON.stringify(places)}`).join(", ")}`,
    );
}

/** The four lights of one window, one under the other, each with its glare. */
async function lightsOf(view, name) {
  const master = `room-${view}-${name}`;
  const { data: colors, width, height } = await readMaster(master);
  const { data: milk } = await readMaster(master, "dark", "milk");
  const count = width * height;
  const one = (data, channel) =>
    Uint8Array.from({ length: count }, (_, i) => data[i * 3 + channel]);
  return Buffer.concat(
    [one(colors, 0), one(colors, 1), one(colors, 2), one(milk, 0)].map(
      (light) => withGlare(light, width, height, scale[view]),
    ),
  );
}

const room = (view) => {
  const { base, tint, lights } = roomViews[view];
  const drawn = (part) => `room-${view}-${part}-dark`;
  return {
    name: `room-${view}`,
    masters: [
      ...[drawn("base"), `${drawn("base")}-tint`],
      ...windowNames.flatMap((name) => [drawn(name), `${drawn(name)}-milk`]),
    ],
    make: async () => {
      checkPlaces(view);
      const kept = quality[view];
      const master = `room-${view}-base`;
      const { data: dusk } = await readMaster(master);
      const { data: colors } = await readMaster(master, "dark", "tint");
      await writeLayer(base, dusk, 3, kept.base, true);
      await writeLayer(tint, colors, 3, kept.tint, true);
      for (const name of windowNames) {
        const pixels = await lightsOf(view, name);
        await writeLayer(lights[name], pixels, 1, kept.light);
        checkWeight(
          `${view} ${name}`,
          [base, tint, lights[name]],
          pictureBudgets.live[view],
        );
      }
    },
  };
};

/** Glass on nothing shows every flaw, so these start higher than most. */
const start = { avif: 74, webp: 90 };

/** A thing on nothing. */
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

/** The last of the grain in the dark of a lit pane's picture. */
const DARK = 0.0008;

/** Only light, on black: the page adds it to the dark window. */
const litPane = (picture, i) => ({
  name: `fan-${i + 1}`,
  masters: [`fan-window-${i + 1}-dark`],
  make: async () => {
    const { width, height } = picture.avif;
    const whole = await readInLight(`fan-window-${i + 1}`);
    const { pixels } = shrink(whole, width, height);
    const bytes = Uint8Array.from({ length: width * height * 3 }, (_, at) =>
      byteOf(pixels[Math.floor(at / 3) * 4 + (at % 3)] - DARK),
    );
    await writePicture(picture, bytes, 3, pictureBudgets.piece, start);
  },
});

await runJobs("identity", [
  room("wide"),
  room("phone"),
  cut("glass", "glass-row", glassPicture),
  cut("fan-off", "fan-window", fanPictures.off),
  ...fanPictures.panes.map(litPane),
]);
