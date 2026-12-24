import { readFileSync } from "node:fs";

import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { artPieces, states } from "@/components/brand/art/registry";
import {
  iconNames,
  interfaceIcons,
  type InterfaceIcon,
} from "@/components/brand/icons/shapes";
import { stateIconNames } from "@/components/brand/icons/state-shapes";
import { glyphNames } from "@/components/brand/marks/shapes";
import { locales } from "@/lib/i18n/editions";
import { countryMaps } from "@/lib/maps";
import { shareArtPath, shareKinds } from "@/lib/seo/share-art";

import { previewCopy } from "../fixtures";
import { appIcons, ArtShowcase, lockupVariants } from "./art-showcase";

// Spec 0020, AC-9: every registered piece of brand art is on the preview
// page, on dark and on light, in both directions. A piece added to the
// registry in a group the page does not show fails here by its own name.

// The dictionary module reads the route's edition, which only Next provides.
vi.mock("next/root-params", () => ({ edition: vi.fn() }));
// The share image size sits beside the CMS image helper, which reads env vars.
vi.mock("@/sanity/lib/image", () => ({ urlFor: vi.fn() }));

const brands = {
  ar: "فيوتشر فيجن | تقنية وإعلام",
  en: "Future Vision | Tech & Media",
};

const count = (html: string, text: string) => html.split(text).length - 1;

describe.each(locales)("the art showcase (%s)", (locale) => {
  const html = renderToStaticMarkup(
    createElement(ArtShowcase, { locale, brands }),
  );
  // Each block comes on dark, then on light: sort them by their tone.
  const sections = html.split(/(?=<section )/).filter(Boolean);
  const tones = {
    dark: sections.filter((s) => !/^<section [^>]*data-tone="light"/.test(s)),
    light: sections.filter((s) => /^<section [^>]*data-tone="light"/.test(s)),
  };

  it("shows each block on both tones", () => {
    expect(tones.dark.length).toBeGreaterThan(0);
    expect(tones.light).toHaveLength(tones.dark.length);
  });

  describe.each(["dark", "light"] as const)("on %s", (tone) => {
    const page = tones[tone].join("");

    // covers: AC-9 (spec 0020)
    it("shows every registry piece, captioned, in both directions", () => {
      const missing = [...new Set(artPieces.map((piece) => piece.name))].filter(
        (name) =>
          count(page, `data-art-preview="${name}"`) !== 2 ||
          count(page, `data-art="${name}"`) < 2 ||
          count(page, `<bdi dir="ltr">${name}</bdi>`) < 2,
      );
      expect(missing).toEqual([]);
    });

    // covers: AC-9 (spec 0020)
    it("shows every mark at 24, 32 and 48 in both directions", () => {
      const missing = glyphNames.filter((name) => {
        const cells = page
          .split(`data-mark-preview="${name}"`)
          .slice(1)
          .map((cell) => cell.slice(0, cell.indexOf("</li>")));
        return !(
          cells.length === 2 &&
          cells.every((cell) =>
            [24, 32, 48].every((px) => cell.includes(`width="${px}"`)),
          )
        );
      });
      expect(missing).toEqual([]);
    });

    // covers: AC-11 (spec 0021)
    it("shows every new icon at each of its sizes in both directions", () => {
      const small = (name: string) =>
        interfaceIcons.includes(name as InterfaceIcon);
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
    });

    // covers: AC-9 (spec 0020), AC-M8 (0003), AC-Y6 and AC-Y7 (0004)
    it("shows every map, lockup, app icon and share image", () => {
      for (const code of Object.keys(countryMaps)) {
        expect(count(page, `data-map-preview="${code}"`), code).toBe(2);
      }
      for (const shown of locales) {
        for (const variant of lockupVariants) {
          const name = `${variant}-${shown}`;
          expect(count(page, `data-lockup-preview="${name}"`), name).toBe(1);
        }
        for (const kind of shareKinds) {
          const src = shareArtPath(kind, shown).replaceAll("&", "&amp;");
          expect(count(page, `src="${src}"`), src).toBe(1);
        }
      }
      for (const { src } of appIcons) {
        expect(count(page, `src="${src}"`), src).toBe(1);
      }
    });

    it("loads every picture lazily", () => {
      const pictures = page.match(/<img [^>]*>/g) ?? [];
      expect(pictures.length).toBeGreaterThan(0);
      expect(pictures.filter((img) => !img.includes('loading="lazy"'))).toEqual(
        [],
      );
    });
  });

  // covers: AC-9 (spec 0020)
  it("says when a visitor meets each state", () => {
    const { stateNotes } = previewCopy[locale].art;
    expect(Object.keys(stateNotes).sort()).toEqual(
      states.map((piece) => piece.name).sort(),
    );
  });
});

// covers: AC-9 (spec 0020)
it("is on its own preview page, linked from the design preview", () => {
  const read = (path: string) =>
    readFileSync(new URL(path, import.meta.url), "utf8");
  expect(read("./page.tsx")).toMatch(/<ArtShowcase\s/);
  expect(read("../page.tsx")).toContain('editionPath(edition, "/design/art")');
});
