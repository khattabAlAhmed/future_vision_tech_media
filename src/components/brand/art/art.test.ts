import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";

import { artProblems, cropProblems } from "./checks";
import type { ArtShape } from "./kit";
import { artBudgets, artPieces, scenes } from "./registry";

// Every registered piece against the kit rules (spec 0020, AC-1) and its
// markup budget (AC-6).

describe("every piece follows the kit", () => {
  // covers: AC-1 (spec 0020)
  it.each(artPieces.map((piece) => [piece.name, piece] as const))(
    "%s uses only kit shapes on the V's angles, inside its board",
    (_, piece) => {
      expect(artProblems(piece.shapes(), piece.layer)).toEqual([]);
    },
  );

  // covers: AC-S3 (spec 0020.2)
  it.each(scenes.map((piece) => [piece.name, piece] as const))(
    "scene %s keeps its main shapes inside the card crop",
    (_, piece) => {
      expect(cropProblems(piece.shapes())).toEqual([]);
    },
  );

  // covers: AC-1 (spec 0020)
  it("reports a 30 degree edge, a stray circle and a filled note", () => {
    const stock: ArtShape[] = [
      {
        kind: "line",
        polys: [
          {
            points: [
              [10, 10],
              [
                10 + 40 * Math.cos(Math.PI / 6),
                10 + 40 * Math.sin(Math.PI / 6),
              ],
            ],
            closed: false,
            stroke: "line",
          },
        ],
      },
      { kind: "facet", polys: [], circles: [{ cx: 20, cy: 20, r: 5 }] },
      {
        kind: "annotation",
        polys: [
          {
            points: [
              [0, 0],
              [4, 0],
              [4, 4],
            ],
            closed: true,
            fill: "light",
          },
        ],
      },
      {
        kind: "line",
        polys: [
          {
            points: [
              [600, 10],
              [700, 10],
            ],
            closed: false,
          },
        ],
      },
    ];
    expect(artProblems(stock, "scene")).toEqual([
      "line edge at 150.0 degrees",
      "a circle in a facet",
      "a filled annotation",
      "a point outside the board at 700.0,10.0",
    ]);
  });
});

describe("art budgets", () => {
  // covers: AC-6 (spec 0020)
  it.each(artPieces.map((piece) => [piece.name, piece] as const))(
    "%s renders within its layer's budget in both languages",
    (_, piece) => {
      for (const words of [ar.art, en.art]) {
        const markup = renderToStaticMarkup(piece.render(words));
        expect(markup).toContain(`data-art="${piece.name}"`);
        expect(new TextEncoder().encode(markup).length).toBeLessThanOrEqual(
          artBudgets[piece.layer],
        );
      }
    },
  );
});
