import { Suspense } from "react";

import { getEdition } from "@/lib/i18n/current";
import {
  editionFor,
  editions,
  localeNames,
  otherLocale,
} from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { EditionLink } from "./edition-link";

// One link to the same page in the other language of the same market,
// labeled in that language's own script. No flags. A page with no version in
// that language (the not found pages) links to its home (spec 0009, AC-8).
// The fallback is the home link, so the shared layout stays prerendered.
export async function LanguageSwitch({ className }: { className?: string }) {
  const { locale, market } = await getEdition();
  const targetLocale = otherLocale(locale);
  const target = editionFor(targetLocale, market);
  const label = localeNames[targetLocale];

  return (
    <Suspense
      fallback={
        <a
          href={editionPath(target)}
          lang={targetLocale}
          hrefLang={editions[target].hreflang}
          className={className}
        >
          {label}
        </a>
      }
    >
      <EditionLink
        target={target}
        checkAlternate
        lang={targetLocale}
        className={className}
      >
        {label}
      </EditionLink>
    </Suspense>
  );
}
