import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import * as layout from "../../../../art/house-layout.mjs";
import type { Picture, PictureFile } from "../shared/pictures";
import {
  boxPictures,
  closePictures,
  friezePicture,
  houses,
  panesPicture,
  pictureBudgets,
  postPictures,
  sealPicture,
  stairPicture,
  stillPictures,
  thumbsPicture,
  type Area,
} from "./pictures";

// The files as they ship. `npm run art:social` makes most of them, and
// scripts/art/social-stills.mjs the still frames; no master is needed here.

const folder = join(process.cwd(), "public");
const views = ["wide", "phone"] as const;

const both = ({ avif, webp }: Picture) => [avif, webp];
const each = (pictures: readonly Picture[], budget: number) =>
  pictures.flatMap(both).map((file) => ({ ...file, budget }));

/** Files with a limit of their own. */
const single = [
  ...views.flatMap((view) =>
    each(
      Object.values(stillPictures).map((still) => still[view]),
      pictureBudgets.still[view],
    ),
  ),
  ...each(Object.values(postPictures), pictureBudgets.post),
  ...each([thumbsPicture], pictureBudgets.thumbs),
  ...each([panesPicture, friezePicture, sealPicture], pictureBudgets.small),
];

/** Files that a visitor loads together. A browser takes the AVIF or the WebP. */
const withLit = (
  name: string,
  picture: Picture,
  lit: readonly PictureFile[],
  budget: number,
) =>
  both(picture).map((file) => ({
    name: `${name} with its lights, ${file.src}`,
    files: [file, ...lit],
    budget,
  }));
const together = [
  ...views.map((view) => ({
    name: `the live house, ${view}`,
    files: [houses[view].base, houses[view].light],
    budget: pictureBudgets.live[view],
  })),
  {
    name: "the near window",
    files: [
      closePictures.window,
      closePictures.glow,
      closePictures.shutters.start,
      closePictures.shutters.end,
    ],
    budget: pictureBudgets.close,
  },
  ...views.flatMap((view) =>
    withLit(
      "the letter boxes",
      boxPictures[view],
      Object.values(boxPictures[view].lit),
      pictureBudgets.boxes[view],
    ),
  ),
  ...withLit(
    "the cut open house",
    stairPicture,
    stairPicture.lit,
    pictureBudgets.stair,
  ),
];

const files = [
  ...new Map(
    [...single, ...together.flatMap((set) => set.files)].map((file) => [
      file.src,
      file,
    ]),
  ).values(),
];
const bytesOf = ({ src }: PictureFile) => statSync(join(folder, src)).size;

describe("the page's pictures", () => {
  // covers: AC-H16 (spec 0023.8)
  it.each(files)("$src has its size and format", async (file) => {
    const { width, height, format } = await sharp(
      readFileSync(join(folder, file.src)),
    ).metadata();
    expect({ width, height, format }).toEqual({
      width: file.width,
      height: file.height,
      // sharp calls the container of an AVIF "heif".
      format: file.src.endsWith(".avif") ? "heif" : "webp",
    });
  });

  // covers: AC-H16
  it.each(single)("$src is light enough", (file) => {
    expect(bytesOf(file)).toBeLessThanOrEqual(file.budget);
  });

  // covers: AC-H16
  it.each(together)("$name: light enough together", (set) => {
    const bytes = set.files.map(bytesOf).reduce((sum, size) => sum + size);
    expect(bytes).toBeLessThanOrEqual(set.budget);
  });

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/social")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/social/", "")).toSorted(),
    );
  });
});

describe("the windows of the house", () => {
  const near = (said: Area, drawn: readonly number[]) =>
    said.forEach((share, i) => expect(share).toBeCloseTo(drawn[i] ?? NaN, 3));

  // covers: AC-H4
  it.each(views)("are where they were drawn, %s", (view) => {
    const drawn = layout.windowsOf(view);
    expect(houses[view].windows).toHaveLength(30);
    houses[view].windows.forEach(({ box, room, sill }, i) => {
      const window = drawn[i];
      if (!window) throw new Error(`No window ${i + 1}`);
      near(box, window.box);
      near(room, window.room);
      expect(sill).toBeCloseTo(window.sill, 3);
    });
  });
});
