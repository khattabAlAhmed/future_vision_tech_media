// The four site editions (spec 0003). The only table that pairs a language
// with a market. No server imports: the Studio schemas import this file too.

export const locales = ["ar", "en"] as const;
export type Locale = (typeof locales)[number];

/** The site version: `ye` for `/ar` and `/en`, `sa` for `/sa` and `/sa-en`. */
export const markets = ["ye", "sa"] as const;
export type Market = (typeof markets)[number];

export type Direction = "rtl" | "ltr";

export interface EditionInfo {
  locale: Locale;
  market: Market;
  dir: Direction;
  /** hreflang code for alternates. */
  hreflang: string;
  /** Open Graph locale. */
  ogLocale: string;
}

export const editions = {
  ar: {
    locale: "ar",
    market: "ye",
    dir: "rtl",
    hreflang: "ar",
    ogLocale: "ar",
  },
  en: {
    locale: "en",
    market: "ye",
    dir: "ltr",
    hreflang: "en",
    ogLocale: "en",
  },
  sa: {
    locale: "ar",
    market: "sa",
    dir: "rtl",
    hreflang: "ar-SA",
    ogLocale: "ar_SA",
  },
  "sa-en": {
    locale: "en",
    market: "sa",
    dir: "ltr",
    hreflang: "en-SA",
    ogLocale: "en_SA",
  },
} as const satisfies Record<string, EditionInfo>;

export type Edition = keyof typeof editions;

/** In table order: `ar`, `en`, `sa`, `sa-en`. */
export const editionKeys = Object.keys(editions) as Edition[];

/** Each language's name in its own script, so a switch reads right on any page. */
export const localeNames: Record<Locale, string> = {
  ar: "العربية",
  en: "English",
};

export function isEdition(value: unknown): value is Edition {
  return typeof value === "string" && Object.hasOwn(editions, value);
}

export function editionFor(locale: Locale, market: Market): Edition {
  const found = editionKeys.find(
    (key) => editions[key].locale === locale && editions[key].market === market,
  );
  // The table covers every pair, so this never runs.
  if (!found) throw new Error(`No edition for ${locale} and ${market}.`);
  return found;
}

export function otherLocale(locale: Locale): Locale {
  return locale === "ar" ? "en" : "ar";
}

export function otherMarket(market: Market): Market {
  return market === "ye" ? "sa" : "ye";
}
