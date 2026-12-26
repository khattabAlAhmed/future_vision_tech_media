import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import * as layout from "../../../../art/machine-layout.mjs";
import type { Picture } from "../shared/pictures";
import { machineRules, tallWindow } from "./geometry";
import { bayOrder } from "./machine-state";
import {
  consolePictures,
  dialPictures,
  machinePictures,
  pictureBudgets,
  plateFrames,
  platePictures,
  rollerPicture,
  shutterPictures,
  stripPictures,
} from "./pictures";

// The files as they ship. `npm run art:systems` makes them.

const folder = join(process.cwd(), "public");
const listed = (pictures: readonly Picture[], budget: number) =>
  pictures.flatMap(({ avif, webp }) => [
    { ...avif, budget },
    { ...webp, budget },
  ]);
const { lock, key, button, slot } = consolePictures;
const files = [
  ...listed(
    [...Object.values(machinePictures), dialPictures.dial],
    pictureBudgets.large,
  ),
  ...listed(
    [
      ...Object.values(platePictures).flatMap(Object.values<Picture>),
      ...Object.values(stripPictures),
      ...Object.values(shutterPictures),
      lock,
      key,
      button.up,
      button.down,
      slot,
      rollerPicture,
      dialPictures.needle,
    ],
    pictureBudgets.piece,
  ),
];

describe("the page's pictures", () => {
  // covers: AC-C12 (spec 0023.5)
  it.each(files)("$src has its size, format and weight", async (file) => {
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

  // covers: AC-C12
  it("are all listed, and none is heavier than the spec allows", () => {
    expect(readdirSync(join(folder, "art/systems")).toSorted()).toEqual(
      files.map(({ src }) => src.replace("/art/systems/", "")).toSorted(),
    );
    expect(pictureBudgets).toEqual({ large: 84 * 1024, piece: 32 * 1024 });
  });
});

describe.each(["wide", "tall"] as const)("the %s machine", (size) => {
  const drawn = layout[size];
  const machine = machinePictures[size];
  const at = (place: readonly number[]) => layout.fraction(drawn, place);

  // covers: AC-C1, AC-C3
  it("has its bays, rails and ports where the picture has them", () => {
    expect(machine.bays).toEqual(drawn.bays.map(at));
    expect(machine.strip).toEqual(at(drawn.strip));
    expect(machine.console).toEqual(at(drawn.console));
    expect(machine.rails).toEqual(
      layout.rails(drawn).map((ends) => ends.map(at)),
    );
    expect(machine.ports).toEqual(layout.ports(drawn).map(at));
    expect(machine.bays).toHaveLength(bayOrder.length - 1);
  });

  // covers: AC-C1
  it("has its screens where the pictures of the parts have them", () => {
    const [plate, strip] =
      size === "wide"
        ? (["plate", "strip"] as const)
        : (["plateTall", "stripTall"] as const);
    expect(plateFrames.plate[size]).toEqual(
      layout.plateAnchors(layout.boxes[plate], layout.plateFrames[plate]),
    );
    expect(plateFrames.strip[size]).toEqual(
      layout.plateAnchors(layout.boxes[strip], layout.plateFrames[strip]),
    );
  });
});

describe("the machine's own styles", () => {
  const rules = machineRules();

  // covers: AC-C11
  it("give every bay its place on both machines", () => {
    const [wide = "", tall = ""] = rules.split(`@media ${tallWindow}`);
    for (const part of bayOrder)
      for (const half of [wide, tall])
        expect(half).toContain(`.cs-bay[data-part=${part}]{`);
    expect(rules).not.toMatch(/NaN|undefined|Infinity/);
  });

  // covers: AC-C11
  it("change to the tall machine where machine.css does", () => {
    const css = readFileSync(new URL("./machine.css", import.meta.url), "utf8");
    expect(css).toContain(`@media ${tallWindow}`);
  });
});
