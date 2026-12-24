import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";

import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { vCorners, vEye } from "@/components/hero/v3d/geometry";

import {
  avifWidths,
  budgets,
  layers,
  movingBudget,
  pieces,
  shareSize,
  shippedPieces,
  themes,
} from "../../../art/pieces.mjs";
import { codeOnly, sourceHash } from "../../../art/source.mjs";
import { builtServiceGlyphs, seenServiceGlyphs } from "./glyph-names";
import errorFiles from "./art-error.json";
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
const lights = shipped.flatMap(({ art }) => (art.moving ? [art.moving] : []));
const named = files.map((entry) => [entry.picture.file, entry] as const);

describe("the list of pieces", () => {
  // covers: AC-R5 (spec 0021.1)
  it("has a picture for every shipped piece, and no other", () => {
    expect(Object.keys(renderedPieces).toSorted()).toEqual(
      pieceNames.toSorted(),
    );
  });

  // covers: AC-R5 (spec 0021.1)
  it("gives every service glyph a rendered piece", () => {
    expect(glyphs.filter((glyph) => !pieceNames.includes(glyph))).toEqual([]);
    expect(glyphs.filter((glyph) => !isRendered(glyph))).toEqual([]);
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

describe("a set of pictures from one scene", () => {
  // covers: AC-R5, AC-R8 (spec 0021.1)
  it.each([
    ["built-process", [1, 2, 3, 4, 5, 6]],
    // The seventh is `not-found`: the same window, its glass on the floor.
    ["seen-process", [1, 2, 3, 4, 5, 6, 7]],
  ])("marks each picture of %s by which one it is", (scene, variants) => {
    const stages = pieces.filter((piece) => piece.scene === scene);
    expect(stages.map((piece) => piece.variant)).toEqual(variants);
    expect(new Set(stages.map(sourceHash)).size).toBe(stages.length);
  });
});

describe("the error page's own entry", () => {
  // covers: AC-R11 (spec 0021.1): the client code never holds the manifest
  it("is the manifest's entry for that piece", () => {
    const { dark, light } = renderedPieces.error;
    expect(errorFiles.piece).toEqual({
      dark: { avif: dark.avif, webp: dark.webp },
      light: { avif: light.avif, webp: light.webp },
    });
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
    (piece, _theme, { art }) => {
      const widths = (list: readonly ArtFile[]) => list.map((p) => p.width);
      const layer = pieces.find((item) => item.name === piece)?.layer;
      expect(widths(art.avif)).toEqual(avifWidths(layer ?? "scene"));
      expect(art.webp.width).toBe(960);
    },
  );

  it("leaves nothing in the folder that no page can show", () => {
    expect(readdirSync(folder).toSorted()).toEqual(
      [
        ...files.map((entry) => entry.picture.file),
        ...lights.map((light) => light.file),
      ].toSorted(),
    );
  });
});

describe("an emblem's moving light", () => {
  // covers: AC-R12 (spec 0021.1)
  it("comes with every emblem in both themes, and with nothing else", () => {
    const emblems = shippedPieces.filter((piece) => piece.moving);
    expect(emblems.map((piece) => piece.name)).toEqual([
      "built-emblem",
      "seen-emblem",
    ]);
    expect(lights).toHaveLength(emblems.length * themes.length);
  });

  // covers: AC-R12 (spec 0021.1)
  it.each(lights.map((light) => [light.file, light] as const))(
    "%s is light on nothing, in budget",
    async (file, light) => {
      const path = join(folder, file);
      expect(statSync(path).size).toBe(light.bytes);
      expect(light.bytes).toBeLessThanOrEqual(movingBudget);
      const { data, info } = await sharp(path)
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });
      expect([info.width, info.height]).toEqual([light.width, light.height]);
      const solid = Array.from(
        { length: info.width * info.height },
        (_, i) => data[i * info.channels + 3] ?? 0,
      );
      const clear = solid.filter((alpha) => alpha <= 2).length;
      expect(clear / solid.length).toBeGreaterThan(0.4);
      expect(Math.max(...solid.filter((_, i) => i % 7 === 0))).toBeGreaterThan(
        90,
      );
    },
  );
});

describe("the share images' copies", () => {
  const copies = Object.entries(renderedPieces).flatMap(([piece, art]) =>
    art.share ? Object.values(art.share).map((copy) => ({ piece, copy })) : [],
  );

  // covers: AC-R14 (spec 0021.1)
  it("are 1200 by 630 JPEGs of both emblems, one for each direction", async () => {
    expect(copies).toHaveLength(4);
    for (const { copy } of copies) {
      const path = join(process.cwd(), "src/assets/art", copy.file);
      const meta = await sharp(path).metadata();
      expect(meta.format).toBe("jpeg");
      expect([meta.width, meta.height]).toEqual([
        shareSize.width,
        shareSize.height,
      ]);
      // They are read for every card the server draws.
      expect(copy.bytes).toBeLessThanOrEqual(120 * 1024);
      expect(statSync(path).size).toBe(copy.bytes);
    }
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
