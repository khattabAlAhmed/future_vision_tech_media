import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { Picture } from "../shared/pictures";
import {
  goodPictures,
  pictureBudgets,
  pieces,
  scalePictures,
  weightPictures,
} from "./pictures";

// The files as they ship. `npm run art:store` makes them; no master is needed.

const folder = join(process.cwd(), "public");
const listed = (
  pictures: Record<string, Picture>,
  budget: number,
  cut = true,
) =>
  Object.values(pictures).flatMap(({ avif, webp }) => [
    { ...avif, budget, cut },
    { ...webp, budget, cut },
  ]);
const files = [
  ...listed(goodPictures, pictureBudgets.good, false),
  ...listed(pieces, pictureBudgets.piece),
  ...listed(scalePictures, pictureBudgets.scale),
  ...listed(weightPictures, pictureBudgets.piece),
];

describe("the page's pictures", () => {
  // covers: AC-S11 (spec 0023.2)
  it.each(files)("$src has its size, format and weight", async (file) => {
    const bytes = readFileSync(join(folder, file.src));
    const { width, height, format, hasAlpha } = await sharp(bytes).metadata();
    expect({ width, height }).toEqual({
      width: file.width,
      height: file.height,
    });
    // sharp calls the container of an AVIF "heif".
    expect(format).toBe(file.src.endsWith(".avif") ? "heif" : "webp");
    if (file.cut) expect(hasAlpha).toBe(true);
    expect(bytes.length).toBeLessThanOrEqual(file.budget);
  });

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/store")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/store/", "")).toSorted(),
    );
  });
});
