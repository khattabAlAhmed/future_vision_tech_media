// Makes the pictures of the Social media page (spec 0023.8, AC-H16) from
// finished masters: `npm run art:social`, or `npm run art:social -- post-tea`
// for the ones whose name holds that word. Sizes, names and weights are in the
// page's pictures.ts. The still frames and the panes are drawn from these
// layers by social-stills.mjs, not here.

import { postNames } from "../../src/components/services/social-media/pictures.ts";
import { runJobs } from "./page-art.mjs";
import { writeClose, writeFrieze, writeHouse } from "./social-house.mjs";
import {
  writeBoxes,
  writePost,
  writeSeal,
  writeStair,
  writeThumbs,
} from "./social-things.mjs";

const views = ["wide", "phone"];
const drawn = (names) => names.map((name) => `${name}-dark`);
/** A layer of close.glsl comes with a picture of how solid it is. */
const withCover = (names) =>
  drawn(names).flatMap((master) => [master, `${master}-cover`]);

await runJobs("social", [
  ...views.map((view) => ({
    name: `house-${view}`,
    masters: [
      ...drawn([`house-${view}-base`, `house-${view}-lamps`]),
      `house-${view}-lamps-dark-fourth`,
    ],
    make: () => writeHouse(view),
  })),
  {
    name: "close",
    masters: withCover([
      "close-window",
      "close-lamps",
      "close-start",
      "close-end",
    ]),
    make: writeClose,
  },
  { name: "frieze", masters: drawn(["close-frieze"]), make: writeFrieze },
  ...postNames.map((name) => ({
    name: `post-${name}`,
    masters: drawn([`shop-${name}`]),
    make: () => writePost(name),
  })),
  {
    name: "thumbs",
    masters: drawn(postNames.map((name) => `shop-${name}`)),
    make: writeThumbs,
  },
  ...views.map((view) => ({
    name: `boxes-${view}`,
    masters: drawn([`letterboxes-${view}`, `letterboxes-${view}-lit`]),
    make: () => writeBoxes(view),
  })),
  {
    name: "stair",
    masters: drawn([
      "stair",
      "stair-outline",
      ...[1, 2, 3, 4, 5, 6].map((floor) => `stair-${floor}`),
    ]),
    make: writeStair,
  },
  { name: "seal", masters: drawn(["seal", "seal-outline"]), make: writeSeal },
]);
