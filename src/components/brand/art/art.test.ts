import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { NumberFacet } from "@/components/brand/frames/number-facet";
import { Glyph } from "@/components/brand/glyph";
import { glyphNames } from "@/components/brand/marks/shapes";
import { MapArt } from "@/components/maps/map-art";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import { countryMaps } from "@/lib/maps";

import { artProblems, cropProblems } from "./checks";
import { logoFacets, type ArtShape } from "./kit";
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

describe("the logo's own facets", () => {
  // covers: AC-1 (spec 0020)
  it("pass when moved and scaled, and fail when bent", () => {
    const facets = logoFacets([480, 340], 250);
    expect(artProblems(facets, "hero")).toEqual([]);
    const [first, ...rest] = facets;
    const poly = first?.polys[0];
    if (!first || !poly) throw new Error("no facet");
    const [a, b, c] = poly.points as [
      readonly [number, number],
      readonly [number, number],
      readonly [number, number],
    ];
    const bent: ArtShape = {
      ...first,
      polys: [{ ...poly, points: [a, b, [c[0] + 20, c[1]]] }],
    };
    expect(artProblems([bent, ...rest], "hero")).toEqual([
      "a logo facet that is not one of the V's four",
    ]);
  });
});

describe("computed numbers", () => {
  // Node and the browser differ in the last digit of a sine or a cosine, so
  // an unrounded one is a hydration mismatch.
  const unrounded = (markup: string) =>
    // A picture's address ends in a hash, which may well be all digits.
    markup.replace(/\/art\/r\/[\w.-]+/g, "").match(/\d\.\d{4,}/g) ?? [];

  it.each(artPieces.map((piece) => [piece.name, piece] as const))(
    "%s writes at most three decimals into its markup",
    (_, piece) => {
      for (const options of [undefined, { crop: true }]) {
        const markup = renderToStaticMarkup(piece.render(en.art, options));
        expect(unrounded(markup)).toEqual([]);
      }
    },
  );

  it("nor do the marks, the maps and the frames", () => {
    const rest = [
      ...glyphNames.map((name) => createElement(Glyph, { name })),
      ...Object.values(countryMaps).map((country) =>
        createElement(MapArt, { country, locale: "en", words: en.art.map }),
      ),
      createElement(CornerFacets, { sides: ["built", "seen"] }),
      createElement(NumberFacet),
    ];
    for (const piece of rest) {
      expect(unrounded(renderToStaticMarkup(piece))).toEqual([]);
    }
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
