import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { Picture } from "../shared/pictures";
import {
  garagePictures,
  partPictures,
  phonePicture,
  pictureBudgets,
} from "./pictures";

// The files as they ship. No master is needed to check them.

const folder = join(process.cwd(), "public");
const both = ({ avif, webp }: Picture, budget: number) => [
  { ...avif, budget },
  { ...webp, budget },
];
const files = [
  ...both(phonePicture, pictureBudgets.phone),
  ...Object.values(partPictures).flatMap((picture) =>
    both(picture, pictureBudgets.part),
  ),
  ...Object.values(garagePictures).flatMap(({ small, large }) => [
    ...both(small, pictureBudgets.garageSmall),
    ...both(large, pictureBudgets.garageLarge),
  ]),
];

describe("the page's pictures", () => {
  // covers: AC-M13 (spec 0023.3)
  it.each(files)("$src has its size and weight", async (file) => {
    const bytes = readFileSync(join(folder, file.src));
    const { width, height, format } = await sharp(bytes).metadata();
    expect({ width, height }).toEqual({
      width: file.width,
      height: file.height,
    });
    // sharp calls the container of an AVIF "heif".
    expect(format).toBe(file.src.endsWith(".avif") ? "heif" : "webp");
    expect(bytes.length).toBeLessThanOrEqual(file.budget);
  });

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/apps")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/apps/", "")).toSorted(),
    );
  });
});
