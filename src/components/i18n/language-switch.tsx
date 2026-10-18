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
// labeled in that language's own script. No flags. `toHome` (not found
// pages) links to the other language's home instead.
export async function LanguageSwitch({
  className,
  toHome = false,
}: {
  className?: string;
  toHome?: boolean;
}) {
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
        toHome={toHome}
        lang={targetLocale}
        className={className}
      >
        {label}
      </EditionLink>
    </Suspense>
  );
}
