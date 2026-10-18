import { Suspense } from "react";

import { getEdition } from "@/lib/i18n/current";
import { getDictionary } from "@/lib/i18n/dictionary";
import { editionFor, editions, markets } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { EditionLink } from "./edition-link";

// Both market names in the page language: the current one as text, the other
// as a link to the same page on that market (or its home when the page has
// no version there). `toHome` (not found pages) links to its home always.
export async function MarketSwitch({
  className,
  toHome = false,
}: {
  className?: string;
  toHome?: boolean;
}) {
  const { locale, market } = await getEdition();
  const dictionary = await getDictionary();

  return (
    <nav aria-label={dictionary.marketSwitchLabel} className={className}>
      <ul className="flex gap-4">
        {markets.map((item) => {
          const name = dictionary.market[item];
          if (item === market) {
            return (
              <li key={item}>
                <span aria-current="true" className="font-bold">
                  {name}
                </span>
              </li>
            );
          }
          const target = editionFor(locale, item);
          return (
            <li key={item}>
              <Suspense
                fallback={
                  <a
                    href={editionPath(target)}
                    hrefLang={editions[target].hreflang}
                    className="underline"
                  >
                    {name}
                  </a>
                }
              >
                <EditionLink
                  target={target}
                  checkAlternate={!toHome}
                  toHome={toHome}
                  className="underline"
                >
                  {name}
                </EditionLink>
              </Suspense>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
