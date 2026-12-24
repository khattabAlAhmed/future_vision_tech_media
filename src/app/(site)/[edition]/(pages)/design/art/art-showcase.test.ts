import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import {
  iconNames,
  interfaceIcons,
  type InterfaceIcon,
} from "@/components/brand/icons/shapes";
import { stateIconNames } from "@/components/brand/icons/state-shapes";
import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";
import { locales } from "@/lib/i18n/editions";
import { countryMaps } from "@/lib/maps";
import { shareArtPath, shareKinds } from "@/lib/seo/share-art";

import { shippedPieces } from "../../../../../../../art/pieces.mjs";
import { artCopy } from "./art-copy";
import { appIcons, ArtShowcase, lockupVariants, parts } from "./art-showcase";

// Spec 0021, AC-11: every rendered piece and every icon is on the preview
// page, on dark and on light. The list is art/pieces.mjs, the studio's own, so
// a piece the page forgets, or has no words for, fails here by its name.

// The dictionary module reads the route's edition, which only Next provides.
vi.mock("next/root-params", () => ({ edition: vi.fn() }));
// The share image size sits beside the CMS image helper, which reads env vars.
vi.mock("@/sanity/lib/image", () => ({ urlFor: vi.fn() }));

const brands = {
  ar: "فيوتشر فيجن | تقنية وإعلام",
  en: "Future Vision | Tech & Media",
};

const count = (html: string, text: string) => html.split(text).length - 1;
const names = shippedPieces.map((piece) => piece.name);
const isStage = (name: string) => /-process-\d$/.test(name);
const single = names.filter((name) => !isStage(name));

describe.each(locales)("the art showcase (%s)", (locale) => {
  const html = renderToStaticMarkup(
    createElement(ArtShowcase, { locale, brands }),
  ).replaceAll("&#x27;", "'");
  const copy = artCopy[locale];
  // A part's markup, and the part split into its dark and its light grounds.
  const part = (id: string) => {
    const from = html.indexOf(`<section id="${id}"`);
    return html.slice(from, html.indexOf("</section>", from));
  };
  const grounds = (markup: string) => {
    const pieces = markup.split(/(?=<div data-tone=")/).slice(1);
    const of = (tone: string) =>
      pieces.filter((piece) => piece.startsWith(`<div data-tone="${tone}"`));
    return { dark: of("dark"), light: of("light") };
  };

  it("has every part, titled, in order", () => {
    const found = [...html.matchAll(/<section id="([a-z]+)"/g)];
    expect(found.map(([, id]) => id)).toEqual([...parts]);
    for (const id of parts) expect(part(id)).toContain(copy.parts[id].title);
  });

  // covers: AC-11 (spec 0021)
  it("shows every rendered piece on both grounds, with its name and use", () => {
    for (const name of single) {
      const [figure = ""] = html
        .split(`data-art-preview="${name}"`)
        .slice(1)
        .map((rest) => rest.slice(0, rest.indexOf("</figure>")));
      const words = copy.pieces[name];
      expect(words, `${name} has no words in art-copy.ts`).toBeDefined();
      expect(figure, name).toContain(words?.name);
      expect(figure, name).toContain(words?.note);
      const { dark, light } = grounds(figure);
      for (const ground of [dark, light]) {
        expect(ground, name).toHaveLength(1);
        expect(ground[0], name).toContain(`data-art="${name}"`);
      }
    }
  });

  it("has no words for a piece that is gone", () => {
    expect(Object.keys(copy.pieces).filter((n) => !single.includes(n))).toEqual(
      [],
    );
  });

  // covers: AC-11 (spec 0021): card size, each beside its own icon
  it("shows every scene at card size on both grounds", () => {
    const cards = grounds(part("cards"));
    const glyphs = [...builtServiceGlyphs, ...seenServiceGlyphs];
    for (const [ground] of [cards.dark, cards.light]) {
      for (const { value } of glyphs) {
        expect(count(ground ?? "", `data-card-preview="${value}"`)).toBe(1);
        expect(count(ground ?? "", `data-icon="${value}"`)).toBe(1);
      }
    }
  });

  // covers: AC-R8, AC-11 (spec 0021)
  it("shows every stage, and each door's row at six, three and two steps", () => {
    const stages = names.filter(isStage);
    expect(stages).toHaveLength(12);
    for (const name of stages)
      expect(part("process"), name).toContain(`data-art="${name}"`);
    for (const door of ["built", "seen"]) {
      const rows = part("process").split(`data-process="${door}"`).slice(1);
      // Three rows on dark, then the same three on light.
      expect(
        rows.map((row) =>
          count(
            row.split('data-process="')[0] ?? "",
            `data-art="${door}-process-`,
          ),
        ),
      ).toEqual([6, 3, 2, 6, 3, 2]);
    }
  });

  // covers: AC-R9, AC-11 (spec 0021)
  it("shows the numbers as a page does, each over its block", () => {
    const [inUse = ""] = part("numbers")
      .split('data-numbers-preview=""')
      .slice(1);
    const { dark, light } = grounds(inUse.slice(0, inUse.indexOf("</figure>")));
    for (const [ground = ""] of [dark, light]) {
      expect(count(ground, 'class="number-block"')).toBe(3);
      expect(count(ground, "<dd ")).toBe(3);
    }
  });

  // covers: AC-11 (spec 0021)
  it("shows every icon at each of its sizes in both directions", () => {
    const small = (name: string) =>
      interfaceIcons.includes(name as InterfaceIcon);
    const sheets = grounds(part("icons"));
    for (const [page = ""] of [sheets.dark, sheets.light]) {
      const missing = iconNames.filter((name) => {
        const cells = page
          .split(`data-icon-sheet="${name}"`)
          .slice(1)
          .map((cell) => cell.slice(0, cell.indexOf("</li>")));
        return !(
          cells.length === 2 &&
          cells.every(
            (cell) =>
              [24, 32, 48].every((px) => cell.includes(`width="${px}"`)) &&
              cell.includes('width="16"') === small(name) &&
              cell.includes(`<bdi dir="ltr"`),
          )
        );
      });
      expect(missing).toEqual([]);
      for (const name of stateIconNames) {
        expect(count(page, `data-state-sheet="${name}"`), name).toBe(1);
        expect(count(page, `data-state-icon="${name}"`), name).toBe(1);
      }
    }
  });

  it("shows every map and lockup on both grounds", () => {
    const maps = grounds(part("maps"));
    const logo = grounds(part("logo"));
    for (const tone of ["dark", "light"] as const) {
      for (const code of Object.keys(countryMaps))
        expect(
          count(maps[tone].join(""), `data-map-preview="${code}"`),
          code,
        ).toBe(1);
      for (const shown of locales)
        for (const variant of lockupVariants) {
          const name = `${variant}-${shown}`;
          expect(
            count(logo[tone].join(""), `data-lockup-preview="${name}"`),
            name,
          ).toBe(1);
        }
    }
  });

  it("shows every app icon and share image once", () => {
    for (const kind of shareKinds)
      for (const shown of locales) {
        const src = shareArtPath(kind, shown).replaceAll("&", "&amp;");
        expect(count(html, `src="${src}"`), src).toBe(1);
      }
    for (const { src } of appIcons)
      expect(count(html, `src="${src}"`), src).toBe(1);
  });

  it("loads every picture lazily", () => {
    const pictures = html.match(/<img [^>]*>/g) ?? [];
    expect(pictures.length).toBeGreaterThan(0);
    expect(pictures.filter((img) => !img.includes('loading="lazy"'))).toEqual(
      [],
    );
  });
});

// covers: AC-11 (spec 0021)
it("is on its own preview page, linked from the design preview", () => {
  const read = (path: string) =>
    readFileSync(new URL(path, import.meta.url), "utf8");
  expect(read("./page.tsx")).toMatch(/<ArtShowcase\s/);
  expect(read("./page.tsx")).toContain(
    "robots: { index: false, follow: false }",
  );
  expect(read("../page.tsx")).toContain('editionPath(edition, "/design/art")');
});
