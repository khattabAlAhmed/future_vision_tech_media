import { describe, expect, it } from "vitest";

import { countryForMarket, countryMaps, type CountryMapData } from "./index";
import { boundsOf, projectionOf } from "./project";

// Spec 0020.3: the country registry and its projection.

const entries: [string, CountryMapData][] = Object.entries(countryMaps);

describe.each(entries)("the %s entry", (key, country) => {
  // covers: AC-M8
  it("has its ISO code as key, both names, and one main city", () => {
    expect(country.code).toMatch(/^[A-Z]{2}$/);
    expect(country.code).toBe(key);
    expect(country.cities.filter((city) => city.main)).toHaveLength(1);
    expect(new Set(country.cities.map((city) => city.id)).size).toBe(
      country.cities.length,
    );
    for (const { name } of [country, ...country.cities]) {
      expect(name.ar.trim()).not.toBe("");
      expect(name.en.trim()).not.toBe("");
    }
  });

  // covers: AC-M8
  it("places every city inside the outline's box, in a real time zone", () => {
    const [west, south, east, north] = boundsOf(country.outline);
    for (const { lon, lat, timeZone } of country.cities) {
      expect(lon).toBeGreaterThan(west);
      expect(lon).toBeLessThan(east);
      expect(lat).toBeGreaterThan(south);
      expect(lat).toBeLessThan(north);
      expect(() => new Intl.DateTimeFormat("en", { timeZone })).not.toThrow();
    }
  });

  // covers: AC-M2
  it("keeps its outline within 400 points of 3 decimals", () => {
    const points = country.outline.flat();
    expect(points.length).toBeGreaterThan(100);
    expect(points.length).toBeLessThanOrEqual(400);
    for (const value of points.flat()) {
      expect(value).toBe(Math.round(value * 1000) / 1000);
    }
  });

  // covers: AC-M3
  it("fits the 960 by 720 board, touching it on one side", () => {
    const { width, height, project } = projectionOf(country);
    expect(width).toBeLessThanOrEqual(960);
    expect(height).toBeLessThanOrEqual(720);
    expect(width === 960 || height === 720).toBe(true);
    for (const [x, y] of country.outline.flat().map(project)) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(width);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(height);
    }
  });
});

describe("the registry", () => {
  // covers: AC-M1
  it("maps each market to its own country", () => {
    expect(countryForMarket("sa")?.code).toBe("SA");
    expect(countryForMarket("ye")?.code).toBe("YE");
  });

  // covers: AC-M1, AC-M2
  it("lists the main cities, and draws Socotra with Yemen", () => {
    const ids = (country: CountryMapData) => country.cities.map((c) => c.id);
    expect(ids(countryMaps.SA)).toEqual([
      "riyadh",
      "jeddah",
      "makkah",
      "madinah",
      "dammam",
      "tabuk",
      "abha",
      "hail",
    ]);
    expect(ids(countryMaps.YE)).toEqual([
      "sanaa",
      "aden",
      "taiz",
      "hodeidah",
      "mukalla",
      "ibb",
      "marib",
      "sayun",
    ]);
    const socotra = countryMaps.YE.outline.some((ring) =>
      ring.every(([lon, lat]) => lon > 53 && lat < 13),
    );
    expect(socotra).toBe(true);
  });
});
