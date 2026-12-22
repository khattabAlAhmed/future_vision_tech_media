import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { artProblems } from "@/components/brand/art/checks";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import { countryMaps, type CountryMapData } from "@/lib/maps";

import { CountryMapSection, studioCityOn } from "./country-map";
import { MapArt } from "./map-art";
import { shapes } from "./map-shapes";

// The dictionary module reads the route's edition, which only Next provides.
vi.mock("next/root-params", () => ({ edition: vi.fn() }));

// Spec 0020.3: the drawing, its budget, its words and when it shows.

const countries: CountryMapData[] = Object.values(countryMaps);
const languages = [
  ["ar", ar.art.map],
  ["en", en.art.map],
] as const;
const MAP_BUDGET = 16 * 1024;

const section = (props: Parameters<typeof CountryMapSection>[0]) =>
  renderToStaticMarkup(createElement(CountryMapSection, props));

describe.each(countries.map((c) => [c.code, c] as const))(
  "the %s map",
  (_, country) => {
    // covers: AC-1 (spec 0020), AC-M3
    it("draws its pins from the kit, on the V's angles", () => {
      expect(artProblems(shapes(country), "hero")).toEqual([]);
    });

    // covers: AC-6 (spec 0020), AC-M8, AC-M3
    it.each(languages)(
      "stays within 16 KB, named and unmirrored (%s)",
      (locale, words) => {
        const markup = renderToStaticMarkup(
          createElement(MapArt, { country, locale, words }),
        );
        expect(new TextEncoder().encode(markup).length).toBeLessThanOrEqual(
          MAP_BUDGET,
        );
        expect(markup).toContain('role="img"');
        expect(markup).toContain('direction="ltr"');
        expect(markup.match(/data-city=/g)).toHaveLength(8);
        expect(markup.match(/data-on=/g)).toHaveLength(1);
      },
    );

    // covers: AC-M4
    it("lists every city as a button, the main one pressed, no time", () => {
      const html = section({ country, content: null, locale: "en" });
      const pressed = html.match(/aria-pressed="(true|false)"/g);
      expect(pressed).toEqual([
        'aria-pressed="true"',
        ...Array<string>(7).fill('aria-pressed="false"'),
      ]);
      expect(html).not.toMatch(/\d\d:\d\d/);
      const main = country.cities.find((city) => city.main)!;
      expect(html).toContain(`data-city-readout="${main.id}"`);
    });
  },
);

describe("the map section", () => {
  // covers: AC-M6
  it("shows site settings' words, and hides when switched off", () => {
    const content = {
      countryMap: { show: true, heading: "On your time", intro: "By video." },
    };
    const shown = section({ country: countryMaps.SA, content, locale: "en" });
    expect(shown).toContain("On your time");
    expect(shown).toContain("By video.");
    expect(
      section({
        country: countryMaps.SA,
        content: { countryMap: { show: false } },
        locale: "en",
      }),
    ).toBe("");
    expect(section({ country: null, content, locale: "en" })).toBe("");
  });

  // covers: AC-M6, AC-11 (spec 0020)
  it("labels the studio on the Yemen map only, and only when set", () => {
    expect(studioCityOn(countryMaps.YE, "sanaa")).toBe("sanaa");
    expect(studioCityOn(countryMaps.YE, null)).toBeNull();
    expect(studioCityOn(countryMaps.YE, "riyadh")).toBeNull();
    expect(studioCityOn(countryMaps.SA, "riyadh")).toBeNull();
    const content = { studioCity: "sanaa" };
    const words = en.art.map.studio;
    expect(
      section({ country: countryMaps.YE, content, locale: "en" }),
    ).toContain(words);
    expect(
      section({ country: countryMaps.SA, content, locale: "en" }),
    ).not.toContain(words);
  });

  // covers: AC-M7
  it("never says office, branch, base or client in either language", () => {
    for (const country of countries) {
      for (const locale of ["en", "ar"] as const) {
        const text = section({ country, content: null, locale }).replace(
          /<[^>]+>/g,
          " ",
        );
        expect(text).not.toMatch(/\b(office|branch|base|client)/i);
        expect(text).not.toMatch(/مكتب|فرع|مقر|عميل|عملاء/);
      }
    }
  });
});
