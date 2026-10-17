import { defineField } from "sanity";

import { locales, type Locale } from "@/lib/i18n/editions";

// The language list lives once, in src/lib/i18n/editions.ts. Paired fields are built from it.
export const languageNames: Record<Locale, string> = {
  ar: "Arabic",
  en: "English",
};

/** One subfield per language, all of the same type. */
export function localeFields(type: "string" | "text" | "blockContent") {
  return locales.map((locale) =>
    defineField({ name: locale, title: languageNames[locale], type }),
  );
}
