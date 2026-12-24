import type { Locale } from "./editions";

// Latin digits in both languages (spec 0004, AC-6). React Aria gets the same
// locale strings through UiProvider.
export const numberLocales = {
  ar: "ar-u-nu-latn",
  en: "en",
} as const satisfies Record<Locale, string>;

export type NumberLocale = (typeof numberLocales)[Locale];

const formatters: Record<Locale, Intl.NumberFormat> = {
  ar: new Intl.NumberFormat(numberLocales.ar),
  en: new Intl.NumberFormat(numberLocales.en),
};

/** Every number the UI shows goes through here: Latin digits, grouped. */
export function formatNumber(locale: Locale, value: number): string {
  return formatters[locale].format(value);
}

const lists: Record<Locale, Intl.ListFormat> = {
  ar: new Intl.ListFormat("ar"),
  en: new Intl.ListFormat("en"),
};

/** Names as one phrase, with the language's own commas and "and". */
export function formatList(locale: Locale, items: readonly string[]): string {
  return lists[locale].format(items);
}

/**
 * Wraps text in a Unicode left to right isolate, for numbers with a sign
 * inside a plain Arabic string (`+12` would otherwise show as `12+`). In
 * JSX use `<bdi dir="ltr">` instead.
 */
export function isolateLtr(text: string): string {
  return `⁦${text}⁩`;
}
