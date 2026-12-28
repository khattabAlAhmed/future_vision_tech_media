import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { Picture, PictureFile } from "../shared/pictures";
import {
  gatePictures,
  lensNames,
  lenses,
  looksPicture,
  pictureBudgets,
  planPictures,
  shotPictures,
  stagePictures,
} from "./pictures";

// The files as they ship. `npm run art:film` makes most of them, and
// scripts/art/film-stills.mjs the still frames; no master is needed here.

const folder = join(process.cwd(), "public");
const isPicture = (value: object): value is Picture =>
  "avif" in value && "webp" in value;

/** The picture itself, and those that belong to it. */
const picturesIn = (value: unknown): Picture[] =>
  typeof value === "object" && value !== null
    ? [
        ...(isPicture(value) ? [value] : []),
        ...Object.values(value).flatMap(picturesIn),
      ]
    : [];

const groups: readonly [unknown, number][] = [
  [[stagePictures, looksPicture], pictureBudgets.still],
  [shotPictures, pictureBudgets.shot],
  [[planPictures, gatePictures], pictureBudgets.piece],
];
const files = groups.flatMap(([pictures, budget]) =>
  picturesIn(pictures)
    .flatMap(({ avif, webp }) => [avif, webp])
    .map((file) => ({ ...file, budget })),
);

const layerSets = lensNames.flatMap((lens) =>
  (["wide", "phone"] as const).map((screen) => {
    const { base, lamps } = lenses[lens][screen];
    return { lens, screen, layers: [base, ...lamps] };
  }),
);
const layers = layerSets.flatMap((set) => set.layers);

const sizeOf = async ({ src }: PictureFile) => {
  const { width, height, format } = await sharp(
    readFileSync(join(folder, src)),
  ).metadata();
  return { width, height, format };
};
const bytesOf = ({ src }: PictureFile) => statSync(join(folder, src)).size;

describe("the page's pictures", () => {
  // covers: AC-V14 (spec 0023.7)
  it.each(files)("$src has its size, format and weight", async (file) => {
    const { width, height } = file;
    // sharp calls the container of an AVIF "heif".
    const format = file.src.endsWith(".avif") ? "heif" : "webp";
    expect(await sizeOf(file)).toEqual({ width, height, format });
    expect(bytesOf(file)).toBeLessThanOrEqual(file.budget);
  });

  // covers: AC-V3
  it.each(layers)("$src has the size the light is read at", async (file) => {
    const { width, height } = file;
    expect(await sizeOf(file)).toEqual({ width, height, format: "webp" });
  });

  // covers: AC-V14
  it.each(layerSets)(
    "all of the $lens lens on a $screen screen fits its budget",
    (set) => {
      const bytes = set.layers.map(bytesOf).reduce((sum, size) => sum + size);
      expect(bytes).toBeLessThanOrEqual(pictureBudgets.live[set.screen]);
    },
  );

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/film")).toSorted()).toEqual(
      [...files, ...layers]
        .map(({ src }) => src.replace("/art/film/", ""))
        .toSorted(),
    );
  });
});
