// Scaffold locale list. Feature 4 (languages, RTL and market routing) owns
// the full routing rules, including the /sa market.
export const locales = ["ar", "en"] as const;

export type Locale = (typeof locales)[number];

export const directions: Record<Locale, "rtl" | "ltr"> = {
  ar: "rtl",
  en: "ltr",
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}
