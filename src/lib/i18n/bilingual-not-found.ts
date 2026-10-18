import { editionPath } from "./paths";

// The not found text when no edition is known (an unknown first segment).
// One source for the reserved bilingual page and the proxy's fallback HTML
// (spec 0003/0001). Arabic first, with the English part marked.

export const bilingualNotFoundTitle = "الصفحة غير موجودة · Page not found";

export const bilingualNotFoundHeading = {
  ar: "الصفحة غير موجودة",
  en: "Page not found",
} as const;

export const bilingualNotFoundLinks = [
  {
    href: editionPath("ar"),
    hrefLang: "ar",
    lang: undefined,
    label: "الرئيسية",
  },
  {
    href: editionPath("en"),
    hrefLang: "en",
    lang: "en",
    label: "English home",
  },
] as const;
