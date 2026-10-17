import { locales, type Locale } from "@/app/(site)/locales";

import { languageNames } from "./languages";

// Validation helpers shared by every schema type. They only guard publishing:
// a draft can still be saved with one language empty.

// Whitespace only text counts as empty, so `coalesce` fallbacks in queries
// (which skip only null) never pick up a blank value.
function isFilled(value: unknown): boolean {
  if (typeof value === "string") return value.trim() !== "";
  if (Array.isArray(value)) return value.length > 0;
  return value !== undefined && value !== null;
}

// Reads one language from a paired `{ar, en}` value of unknown shape.
function pick(value: unknown, locale: Locale): unknown {
  if (typeof value !== "object" || value === null) return undefined;
  return (value as Partial<Record<Locale, unknown>>)[locale];
}

function missingLocales(value: unknown): Locale[] {
  return locales.filter((locale) => !isFilled(pick(value, locale)));
}

function missingMessage(missing: Locale[]): string {
  const names = missing.map((locale) => languageNames[locale]).join(" and ");
  return `${names} is required.`;
}

/** Both languages must be filled. */
export function requireLocales(value: unknown): true | string {
  const missing = missingLocales(value);
  return missing.length === 0 ? true : missingMessage(missing);
}

/** Optional field: both languages or neither. */
export function bothOrNeither(value: unknown): true | string {
  const missing = missingLocales(value);
  if (missing.length === 0 || missing.length === locales.length) return true;
  return `${missingMessage(missing)} Fill both languages or leave both empty.`;
}

/** Longest allowed length per language, for `localeString` and `localeText`. */
export function maxLocaleLength(max: number) {
  return (value: unknown): true | string => {
    const tooLong = locales.filter((locale) => {
      const text = pick(value, locale);
      return typeof text === "string" && text.length > max;
    });
    if (tooLong.length === 0) return true;
    const names = tooLong.map((locale) => languageNames[locale]).join(" and ");
    return `${names} is longer than ${max} characters.`;
  };
}

// International form: a plus, a country code, then digits only (E.164).
const internationalPhonePattern = /^\+[1-9]\d{7,14}$/;

/** Phone or WhatsApp number in international form, for example +967… or +966…. */
export function internationalPhone(value: unknown): true | string {
  if (value === undefined || value === null || value === "") return true;
  if (typeof value === "string" && internationalPhonePattern.test(value)) {
    return true;
  }
  return "Use international form with no spaces, for example +967712345678 or +966512345678.";
}

/** An `accessibleImage` field that must hold an uploaded image. */
export function requireImage(value: unknown): true | string {
  const image =
    typeof value === "object" && value !== null
      ? (value as { image?: { asset?: unknown } }).image
      : undefined;
  return image?.asset ? true : "Image is required.";
}

/** URL schemes allowed for links inside rich text. */
export const linkSchemes = ["http", "https", "mailto", "tel"];
