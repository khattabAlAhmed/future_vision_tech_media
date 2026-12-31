import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { filmBudgets, filmFolder, restWidths, stageFilms } from "./films";

const publicDir = fileURLToPath(new URL("../../../../public", import.meta.url));
const bytesOf = (path: string) => statSync(path).size;
const sum = (sizes: number[]) => sizes.reduce((all, size) => all + size, 0);
const two = (n: number) => String(n).padStart(2, "0");

const sets = Object.entries(stageFilms).flatMap(([glyph, film]) =>
  film.themes.map((theme) => ({
    name: `${glyph}/${theme}`,
    film,
    folder: join(publicDir, filmFolder(glyph), theme),
  })),
);

describe.each(sets)("the film of $name", ({ film, folder }) => {
  const last = film.rests.at(-1) ?? 0;
  const frames = [
    ...Array.from({ length: last + 1 }, (_, n) => `f-${two(n)}.avif`),
    ...Array.from({ length: film.run }, (_, n) => `run-${n}.avif`),
  ];

  // covers: AC-I7, AC-I9 (spec 0023.9)
  it("has every frame, in both sizes, and nothing left over", () => {
    const framesIn = (path: string) =>
      readdirSync(path).filter((name) => /^(f|run)-/.test(name));
    expect(framesIn(folder).toSorted()).toEqual(frames.toSorted());
    expect(framesIn(join(folder, "s")).toSorted()).toEqual(frames.toSorted());
  });

  // covers: AC-I17
  it("is as large as its entry says", async () => {
    const { width, height } = film;
    const sizeOf = async (name: string) => {
      const { width, height } = await sharp(join(folder, name)).metadata();
      return [width, height];
    };
    for (const name of frames.filter((_, i) => i % 8 === 0)) {
      expect(await sizeOf(name)).toEqual([width, height]);
      expect(await sizeOf(`s/${name}`)).toEqual([width / 2, height / 2]);
    }
    const { wide, phone } = restWidths;
    for (const type of ["avif", "webp"]) {
      expect(await sizeOf(`rest.${type}`)).toEqual([wide, (wide * 3) / 4]);
      expect(await sizeOf(`rest-s.${type}`)).toEqual([phone, (phone * 3) / 4]);
    }
  });

  // covers: AC-I17
  it("keeps to the weights of the spec", () => {
    const { rest, film: budget } = filmBudgets;
    expect(bytesOf(join(folder, "rest.avif"))).toBeLessThanOrEqual(rest.wide);
    expect(bytesOf(join(folder, "rest-s.avif"))).toBeLessThanOrEqual(
      rest.phone,
    );
    const weigh = (path: string) =>
      sum(frames.map((name) => bytesOf(join(path, name))));
    expect(weigh(folder)).toBeLessThanOrEqual(budget.wide);
    expect(weigh(join(folder, "s"))).toBeLessThanOrEqual(budget.phone);
  });
});

describe("the pieces of the track and the sheet", () => {
  // covers: AC-I17
  it("are all there, and weigh little", () => {
    const styles = ["stage.css", "sections.css"]
      .map((name) => readFileSync(new URL(name, import.meta.url), "utf8"))
      .join();
    const used = [
      ...new Set(
        [...styles.matchAll(/url\("(\/art\/[^"]+)"\)/g)].map(([, url]) =>
          join(publicDir, url ?? ""),
        ),
      ),
    ];
    expect(used).toHaveLength(12);
    expect(used.filter((path) => !existsSync(path))).toEqual([]);
    expect(sum(used.map(bytesOf))).toBeLessThanOrEqual(120 * 1024);
  });
});
