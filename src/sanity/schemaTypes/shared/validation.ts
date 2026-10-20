import { locales, type Locale } from "@/lib/i18n/editions";
import { imageRefSize } from "@/lib/media/asset-ref";

import { languageNames } from "./languages";

export { imageRefSize };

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

/** A plain `image` field that must hold a square upload of at least `min` pixels. */
export function squareImage(min: number) {
  return (value: unknown): true | string => {
    const ref =
      typeof value === "object" && value !== null
        ? (value as { asset?: { _ref?: unknown } }).asset?._ref
        : undefined;
    if (ref === undefined) return "Image is required.";
    const size = imageRefSize(ref);
    if (!size) return "Upload the image again: its size could not be read.";
    if (size.width !== size.height) {
      return `Use a square image (this one is ${size.width}×${size.height}).`;
    }
    if (size.width < min) {
      return `Use an image at least ${min}×${min} pixels (this one is ${size.width}×${size.height}).`;
    }
    return true;
  };
}

/**
 * Warns (never blocks) when an `accessibleImage` is narrower than `min`
 * pixels, read from the asset id (spec 0007, AC-5). Use with `.warning()`.
 */
export function minWidthWarning(min: number) {
  return (value: unknown): true | string => {
    const ref =
      typeof value === "object" && value !== null
        ? (value as { image?: { asset?: { _ref?: unknown } } }).image?.asset
            ?._ref
        : undefined;
    const size = imageRefSize(ref);
    if (!size || size.width >= min) return true;
    return `This image is ${size.width} pixels wide. Use one at least ${min} pixels wide so it stays sharp on large screens.`;
  };
}

/** The slice of the Studio client a file rule needs. */
export interface AssetLookup {
  getClient: (options: { apiVersion: string }) => {
    fetch: (query: string, params: { ref: string }) => Promise<unknown>;
  };
}

const assetQuery = `*[_id == $ref][0]{ size, mimeType }`;

const megabytes = (bytes: number) =>
  `${Math.round((bytes / 1024 / 1024) * 10) / 10} MB`;

/**
 * Blocks a `file` upload of the wrong type or over `maxBytes`. File
 * references carry no size, so it reads the asset through the Studio client
 * (spec 0007, AC-14). An empty field passes; `required()` covers that.
 */
export function fileAssetRule({
  mimeType,
  maxBytes,
}: {
  mimeType: string;
  maxBytes: number;
}) {
  return async (
    value: unknown,
    context: AssetLookup,
  ): Promise<true | string> => {
    const ref =
      typeof value === "object" && value !== null
        ? (value as { asset?: { _ref?: unknown } }).asset?._ref
        : undefined;
    if (typeof ref !== "string") return true;

    const reupload =
      "Upload the file again: its size or type could not be read.";
    let asset: unknown;
    try {
      asset = await context
        .getClient({ apiVersion: "2025-01-01" })
        .fetch(assetQuery, { ref });
    } catch {
      return reupload;
    }
    const { size, mimeType: actual } =
      typeof asset === "object" && asset !== null
        ? (asset as { size?: unknown; mimeType?: unknown })
        : {};
    if (typeof size !== "number" || typeof actual !== "string") return reupload;
    if (actual !== mimeType) {
      return `Use a ${mimeType} file (this one is ${actual}).`;
    }
    if (size > maxBytes) {
      return `Use a file of at most ${megabytes(maxBytes)} (this one is ${megabytes(size)}). Compress it with the preset in the field description.`;
    }
    return true;
  };
}

/**
 * Warns (never blocks) when years of experience disagrees with the founding
 * year. Both numbers stay fields (spec 0006, AC-14).
 */
export function yearsMatchFounding(
  yearsExperience: unknown,
  foundedYear: unknown,
  currentYear: number,
): true | string {
  if (typeof yearsExperience !== "number" || typeof foundedYear !== "number") {
    return true;
  }
  const expected = currentYear - foundedYear;
  return yearsExperience === expected
    ? true
    : `The founding year gives ${expected} years. Check that this number is still right.`;
}

/** URL schemes allowed for links inside rich text. */
export const linkSchemes = ["http", "https", "mailto", "tel"];
