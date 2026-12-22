import type { Market } from "@/lib/i18n/editions";

import { sa } from "./countries/sa";
import { ye } from "./countries/ye";
import type { CountryMapData } from "./types";

export type { CountryMapData, LonLat, MapCity } from "./types";

// The country registry (spec 0020.3, AC-M1): the only place that holds
// country data. A new country is one file in countries/ and one line here
// (AC-M8); a page shows it once a market maps to it.

export const countryMaps = { SA: sa, YE: ye } as const satisfies Record<
  string,
  CountryMapData
>;

export type CountryCode = keyof typeof countryMaps;

const byMarket: Partial<Record<Market, CountryCode>> = { sa: "SA", ye: "YE" };

/** The country a market's visitors see, or null when none is registered. */
export function countryForMarket(market: Market): CountryMapData | null {
  const code = byMarket[market];
  return code ? countryMaps[code] : null;
}
