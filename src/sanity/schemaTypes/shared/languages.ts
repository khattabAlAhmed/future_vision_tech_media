import { defineField } from "sanity";

import { locales, type Locale } from "@/app/(site)/locales";

// The language list lives once, in locales.ts. Paired fields are built from it.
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
