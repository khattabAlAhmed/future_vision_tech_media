import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { vCorners, vEye } from "@/components/hero/v3d/geometry";
import { sceneComponents } from "@/components/brand/art/registry";

import {
  budgets,
  layers,
  pieces,
  shippedPieces,
  themes,
  waitingGlyphs,
} from "../../../art/pieces.mjs";
import { codeOnly, sourceHash } from "../../../art/source.mjs";
import { builtServiceGlyphs, seenServiceGlyphs } from "./glyph-names";
import { isRendered, renderedPieces, type ArtFile } from "./rendered-art";

// The rendered pictures as they ship (spec 0021.1, AC-R5): files, weight,
// size, soft edges, and whether each still matches its scene. Reads files
// only: no graphics chip and no master is needed.

const folder = join(process.cwd(), "public/art/r");
const pieceNames = shippedPieces.map((piece) => piece.name);
const glyphs = [...builtServiceGlyphs, ...seenServiceGlyphs].map(
  (glyph) => glyph.value,
);

const shipped = Object.entries(renderedPieces).flatMap(([piece, art]) =>
  themes.map((theme) => ({ piece, theme, art: art[theme] })),
);
const files = shipped.flatMap(({ piece, theme, art }) => [
  ...art.avif.map((picture) => ({ piece, theme, format: "avif", picture })),
  { piece, theme, format: "webp", picture: art.webp },
]);
const named = files.map((entry) => [entry.picture.file, entry] as const);

describe("the list of pieces", () => {
  // covers: AC-R5 (spec 0021.1)
  it("has a picture for every shipped piece, and no other", () => {
    expect(Object.keys(renderedPieces).toSorted()).toEqual(
      pieceNames.toSorted(),
    );
  });

  // covers: AC-R5 (spec 0021.1)
  it("gives every service glyph a piece, or says it still waits for one", () => {
    const answered = [...pieceNames, ...waitingGlyphs];
    expect(glyphs.filter((glyph) => !answered.includes(glyph))).toEqual([]);
    expect(waitingGlyphs.filter((glyph) => isRendered(glyph))).toEqual([]);
    // Until it is rendered, a waiting glyph shows its old drawing.
    expect(
      waitingGlyphs.filter((glyph) => !Object.hasOwn(sceneComponents, glyph)),
    ).toEqual([]);
  });

  it("names each piece once", () => {
    const names = pieces.map((piece) => piece.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("the source of each picture", () => {
  // covers: AC-R5, the first invariant (spec 0021)
  it.each(shippedPieces.map((piece) => [piece.name, piece] as const))(
    "%s was drawn from the scene file as it is now",
    (name, piece) => {
      expect(
        isRendered(name) && renderedPieces[name].source,
        `Render it again: npm run art:render -- ${name}, then npm run art:export -- ${name}`,
      ).toBe(sourceHash(piece));
    },
  );

  it("ignores comments and spacing, and nothing else", () => {
    const scene = "float a = 1.; // one\n\n  /* two\n lines */ float b = 2.;";
    expect(codeOnly(scene)).toBe("float a = 1.;\nfloat b = 2.;");
    expect(codeOnly(scene.replace("2.", "3."))).not.toBe(codeOnly(scene));
  });
});

describe("the files", () => {
  // covers: AC-5, AC-R4, AC-R5 (spec 0021)
  it.each(named)(
    "%s is on disk, true to size and in budget",
    async (file, { format, piece, picture }) => {
      const path = join(folder, file);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBe(picture.bytes);
      const budget = (budgets as Record<string, Record<number, number>>)[
        format
      ]?.[picture.width];
      expect(picture.bytes).toBeLessThanOrEqual(budget ?? 0);

      const meta = await sharp(path).metadata();
      expect([meta.width, meta.height]).toEqual([
        picture.width,
        picture.height,
      ]);
      const layer =
        pieces.find((item) => item.name === piece)?.layer ?? "scene";
      expect(picture.width / picture.height).toBeCloseTo(
        layers[layer].width / layers[layer].height,
        2,
      );
    },
  );

  // covers: AC-4, AC-R5 (spec 0021)
  it.each(named)("%s melts at its edges and is solid inside", async (file) => {
    const { data, info } = await sharp(join(folder, file))
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const alpha = (x: number, y: number) =>
      data[(y * info.width + x) * info.channels + 3];
    const [right, bottom] = [info.width - 1, info.height - 1];
    const [midX, midY] = [right >> 1, bottom >> 1];
    const border = [
      [0, 0],
      [right, 0],
      [0, bottom],
      [right, bottom],
      [midX, 0],
      [midX, bottom],
      [0, midY],
      [right, midY],
    ] as const;
    for (const [x, y] of border) expect(alpha(x, y)).toBeLessThanOrEqual(4);
    expect(alpha(midX, midY)).toBe(255);
  });

  // covers: AC-5 (spec 0021)
  it.each(shipped.map((entry) => [entry.piece, entry.theme, entry] as const))(
    "%s in %s comes at every width",
    (_piece, _theme, { art }) => {
      const widths = (list: readonly ArtFile[]) => list.map((p) => p.width);
      expect(widths(art.avif)).toEqual(Object.keys(budgets.avif).map(Number));
      expect(art.webp.width).toBe(960);
    },
  );

  it("leaves nothing in the folder that no page can show", () => {
    expect(readdirSync(folder).toSorted()).toEqual(
      files.map((entry) => entry.picture.file).toSorted(),
    );
  });
});

describe("the picture itself, as the export measured it", () => {
  // covers: AC-1, AC-R2 (spec 0021)
  it.each(shipped.map((entry) => [entry.piece, entry.theme, entry] as const))(
    "%s in %s fills the board and ends on the page colour",
    (_piece, _theme, { art }) => {
      expect(art.fill).toBeGreaterThanOrEqual(0.7);
      expect(art.fill).toBeLessThanOrEqual(0.88);
      expect(art.ground).toBeLessThanOrEqual(3);
    },
  );
});

describe("the V in the render studio", () => {
  const shapes = readFileSync(
    join(process.cwd(), "art/studio/lib/shapes.glsl"),
    "utf8",
  );
  const numbers = (name: string) => {
    const value = new RegExp(
      String.raw`const (?:float|vec2) ${name} = (?:vec2\()?([^;)]+)`,
    ).exec(shapes)?.[1];
    return value?.split(",").map(Number);
  };

  // covers: AC-3 (spec 0021)
  it("is the logo's own V, corner for corner", () => {
    expect({
      leftTip: numbers("V_LEFT_TIP"),
      leftBase: numbers("V_LEFT_BASE"),
      point: numbers("V_POINT"),
      valley: numbers("V_VALLEY"),
      rightTip: numbers("V_RIGHT_TIP"),
      rightBase: numbers("V_RIGHT_BASE"),
    }).toEqual(vCorners);
    expect(numbers("EYE_RING")).toEqual([vEye.ring.cx, vEye.ring.cy]);
    expect(numbers("EYE_RING_R")).toEqual([vEye.ring.r]);
    expect(numbers("EYE_RING_W")).toEqual([vEye.ring.width]);
    expect(numbers("EYE_PUPIL")).toEqual([vEye.pupil.cx, vEye.pupil.cy]);
    expect(numbers("EYE_PUPIL_R")).toEqual([vEye.pupil.r]);
    expect(numbers("EYE_LIGHT")).toEqual([
      vEye.highlight.cx,
      vEye.highlight.cy,
    ]);
    expect(numbers("EYE_LIGHT_R")).toEqual([vEye.highlight.r]);
  });
});
