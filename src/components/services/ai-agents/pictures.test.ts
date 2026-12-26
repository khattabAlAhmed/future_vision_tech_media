import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import type { Picture } from "../shared/pictures";
import {
  boardPictures,
  deskPictures,
  lampPictures,
  paperPictures,
  pendantPictures,
  pictureBudgets,
} from "./pictures";

// The files as they ship. `npm run art:agents` makes them; no master is needed.

const folder = join(process.cwd(), "public");
const isPicture = (value: object): value is Picture =>
  "avif" in value && "webp" in value;

/** The picture itself, and those that belong to it: its shadow, its lit twin. */
const picturesIn = (value: unknown): Picture[] =>
  typeof value === "object" && value !== null
    ? [
        ...(isPicture(value) ? [value] : []),
        ...Object.values(value).flatMap(picturesIn),
      ]
    : [];

const files = picturesIn([
  boardPictures,
  deskPictures,
  lampPictures,
  paperPictures,
  pendantPictures,
])
  .flatMap(({ avif, webp }) => [avif, webp])
  .map((file) => ({
    ...file,
    budget: pictureBudgets[file.src.includes("-shadow.") ? "shadow" : "piece"],
  }));

describe("the page's pictures", () => {
  // covers: AC-A13 (spec 0023.4)
  it.each(files)("$src has its size, format and weight", async (file) => {
    const bytes = readFileSync(join(folder, file.src));
    const { width, height, format, hasAlpha } = await sharp(bytes).metadata();
    expect({ width, height }).toEqual({
      width: file.width,
      height: file.height,
    });
    // sharp calls the container of an AVIF "heif".
    expect(format).toBe(file.src.endsWith(".avif") ? "heif" : "webp");
    expect(hasAlpha).toBe(true);
    expect(bytes.length).toBeLessThanOrEqual(file.budget);
  });

  it("are all listed", () => {
    expect(readdirSync(join(folder, "art/agents")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/agents/", "")).toSorted(),
    );
  });
});
