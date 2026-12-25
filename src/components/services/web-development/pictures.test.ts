import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { turnSteps } from "../../../../art/pieces.mjs";
import {
  frontPicture,
  pictureBudgets,
  samplePictures,
  shadowPicture,
  turnPictures,
  turnSheet,
  type PictureFile,
} from "./pictures";

// The files as they ship. `npm run art:web` makes them; no master is needed.

const folder = join(process.cwd(), "public");
const both = (
  picture: { avif: PictureFile; webp: PictureFile },
  budget: number,
) => [
  { ...picture.avif, budget },
  { ...picture.webp, budget },
];
const files = [
  ...both(frontPicture, pictureBudgets.front),
  ...both(shadowPicture, pictureBudgets.shadow),
  ...Object.values(turnPictures).map((file) => ({
    ...file,
    budget: pictureBudgets.turn,
  })),
  ...Object.values(samplePictures).flatMap(({ small, large }) => [
    ...both(small, pictureBudgets.sampleSmall),
    ...both(large, pictureBudgets.sampleLarge),
  ]),
];

describe("the page's pictures", () => {
  // covers: AC-W16 (spec 0023.1)
  it.each(files)("$src has its size and weight", async (file) => {
    const bytes = readFileSync(join(folder, file.src));
    const { width, height, format, hasAlpha } = await sharp(bytes).metadata();
    expect({ width, height }).toEqual({
      width: file.width,
      height: file.height,
    });
    // sharp calls the container of an AVIF "heif".
    expect(format).toBe(file.src.endsWith(".avif") ? "heif" : "webp");
    expect(hasAlpha).toBe(!file.src.includes("coffee"));
    expect(bytes.length).toBeLessThanOrEqual(file.budget);
  });

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/web")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/web/", "")).toSorted(),
    );
  });

  // covers: AC-W4
  it("hold every step of the turn, and nothing after the last", async () => {
    const { columns, rows, frames, cell } = turnSheet;
    expect(frames).toBe(turnSteps);
    for (const { src } of Object.values(turnPictures)) {
      const alpha = await sharp(join(folder, src))
        .extractChannel(3)
        .raw()
        .toBuffer({ resolveWithObject: true });
      const solid = (frame: number) => {
        // The V covers the middle of its square in every step.
        const x = ((frame % columns) + 0.5) * cell;
        const y = (Math.floor(frame / columns) + 0.75) * cell;
        const at =
          (Math.round(y) * alpha.info.width + Math.round(x)) *
          alpha.info.channels;
        return (alpha.data[at] ?? 0) > 200;
      };
      const shown = Array.from({ length: columns * rows }, (_, i) => solid(i));
      expect(shown).toEqual(shown.map((_, i) => i < frames));
    }
    // Two sheets of five million pixels take their time on a busy machine.
  }, 30_000);
});
