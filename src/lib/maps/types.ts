// The country registry's shape (spec 0020.3, AC-M1). No server or browser
// imports: the Studio reads city ids from here too.

/** `[lon, lat]`, in degrees. */
export type LonLat = readonly [number, number];

interface Names {
  ar: string;
  en: string;
}

export interface MapCity {
  id: string;
  name: Names;
  lon: number;
  lat: number;
  /** The capital: exactly one per country. */
  main: boolean;
  /** Which side of its pin the name sits on; geography never mirrors. */
  label: "east" | "west";
  /** IANA time zone. */
  timeZone: string;
}

export interface CountryMapData {
  /** ISO 3166 alpha 2. */
  code: string;
  name: Names;
  /** One open ring per landmass or island, largest first. */
  outline: readonly (readonly LonLat[])[];
  cities: readonly MapCity[];
  /** Room round the outline in board units, for names that sit at sea. */
  padding?: { x: number; y: number };
}
