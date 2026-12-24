import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import { countryMaps, type CountryMapData } from "@/lib/maps";

import { CountryMapSection, studioCityOn } from "./country-map";
import { MapArt } from "./map-art";
import {
  DEPTH,
  HOLE_STEP,
  holesOf,
  insideLand,
  mapGeometry,
  PIN,
  RING,
  toCoast,
} from "./map-shapes";

// The dictionary module reads the route's edition, which only Next provides.
vi.mock("next/root-params", () => ({ edition: vi.fn() }));

// Spec 0021.2, AC-I10, and spec 0020.3: the slab, its budget, its words and
// when it shows.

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
    const map = mapGeometry(country);
    const area = (ring: (typeof map.rings)[number]) =>
      ring.reduce((sum, [x, y], i) => {
        const [u, v] = ring[(i + 1) % ring.length] ?? [x, y];
        return sum + (x * v - u * y) / 2;
      }, 0);

    // covers: AC-I10 (spec 0021.2)
    it("keeps every piece of land, islands too, on the board", () => {
      expect(map.rings).toHaveLength(country.outline.length);
      for (const ring of map.rings) {
        expect(area(ring)).toBeGreaterThan(0);
        for (const [x, y] of ring) {
          expect(x).toBeGreaterThanOrEqual(0);
          expect(y).toBeGreaterThanOrEqual(0);
          // The side below it is on the board as well.
          expect(x + DEPTH[0]).toBeLessThanOrEqual(map.width);
          expect(y + DEPTH[1]).toBeLessThanOrEqual(map.height);
        }
      }
    });

    // covers: AC-I10 (spec 0021.2): the light is at the upper left.
    it("shows its side in three tones, only below and to the right", () => {
      expect(DEPTH[0]).toBeGreaterThan(0);
      expect(DEPTH[1]).toBeGreaterThan(0);
      for (const tone of map.sides) {
        expect(tone).toMatch(/^M/);
        expect(tone).not.toMatch(/NaN|undefined|\./);
      }
    });

    // covers: AC-I10 (spec 0021.2)
    it("cuts its holes whole: inside the coast and clear of every pin", () => {
      const pins = map.cities.map(({ city, at }) => ({
        at,
        r: city.main ? RING.main : PIN.city,
      }));
      const holes = holesOf(map.rings, pins, map).flatMap((run) => run.holes);
      expect(holes.length).toBeGreaterThan(300);
      for (const hole of holes) {
        expect(insideLand(hole, map.rings)).toBe(true);
        expect(toCoast(hole, map.rings)).toBeGreaterThan(5.6 / 2 + 2);
        for (const { at, r } of pins) {
          expect(Math.hypot(at[0] - hole[0], at[1] - hole[1])).toBeGreaterThan(
            r + 5.6 / 2,
          );
        }
      }
      expect(map.holes.join("")).toContain(`h${HOLE_STEP + 1}`);
    });

    // covers: AC-M3, AC-I10
    it("sets each city's eye on its own place, the capital first", () => {
      expect(map.cities[0]?.city.main).toBe(true);
      expect(map.cities[0]?.at).toEqual(map.origin);
      for (const { at, city, label } of map.cities) {
        expect(
          insideLand(at, map.rings) || toCoast(at, map.rings) < PIN.city,
          city.id,
        ).toBe(true);
        expect(label[0] > at[0]).toBe(city.label === "east");
      }
    });

    // covers: AC-I10 (spec 0021.2), AC-M8, AC-M3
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
        // One eye is drawn, and shown once per city.
        expect(markup.match(/class="map-pin"/g)).toHaveLength(8);
        expect(markup.match(/class="map-pupil"/g)).toHaveLength(1);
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
