import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { Picture, PictureFile } from "../shared/pictures";
import {
  fanPictures,
  glassPicture,
  pictureBudgets,
  roomViews,
  windowNames,
} from "./pictures";

// The files as they ship. No master is needed here.

const folder = join(process.cwd(), "public");
const both = ({ avif, webp }: Picture) => [avif, webp];
const views = Object.values(roomViews);

const stills = views.flatMap(({ still }) => Object.values(still)).flatMap(both);
const pieces = [glassPicture, fanPictures.off, ...fanPictures.panes].flatMap(
  both,
);
/** Read as numbers and never shown, so their weight counts together, below. */
const layers = views.flatMap(({ base, tint, lights }) => [
  base,
  tint,
  ...Object.values(lights),
]);

const limited: { file: PictureFile; budget: number }[] = [
  ...stills.map((file) => ({ file, budget: pictureBudgets.still })),
  ...pieces.map((file) => ({ file, budget: pictureBudgets.piece })),
  ...layers.map((file) => ({ file, budget: Infinity })),
];
const cases = limited.map((each) => ({ ...each, src: each.file.src }));

const bytesOf = ({ src }: PictureFile) => statSync(join(folder, src)).size;

describe("the page's pictures", () => {
  // covers: AC-B12 (spec 0023.6)
  it.each(cases)("$src has its size, format and weight", async (each) => {
    const { src, width, height } = each.file;
    const bytes = readFileSync(join(folder, src));
    const meta = await sharp(bytes).metadata();
    expect({ width: meta.width, height: meta.height }).toEqual({
      width,
      height,
    });
    // sharp calls the container of an AVIF "heif".
    expect(meta.format).toBe(src.endsWith(".avif") ? "heif" : "webp");
    expect(bytes.length).toBeLessThanOrEqual(each.budget);
  });

  // covers: AC-B12
  it.each(["wide", "phone"] as const)(
    "one window asks for little light in the %s room",
    (name) => {
      const { base, tint, lights } = roomViews[name];
      for (const shape of windowNames) {
        const asked = [base, tint, lights[shape]];
        const bytes = asked.map(bytesOf).reduce((sum, size) => sum + size, 0);
        expect(bytes).toBeLessThanOrEqual(pictureBudgets.live[name]);
      }
    },
  );

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/identity")).toSorted()).toEqual(
      limited
        .map(({ file }) => file.src.replace("/art/identity/", ""))
        .toSorted(),
    );
  });
});
