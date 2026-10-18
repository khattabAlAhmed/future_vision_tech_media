import { Suspense } from "react";

import { getEdition } from "@/lib/i18n/current";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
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
  const linkClass = textLinkStyles({ tone: "ink" });

  return (
    <nav
      aria-label={dictionary.marketSwitchLabel}
      className={cn("text-ink-muted", className)}
    >
      <ul className="flex flex-wrap items-center gap-x-4 gap-y-2 text-small">
        {markets.map((item) => {
          const name = dictionary.market[item];
          if (item === market) {
            return (
              <li key={item}>
                <span aria-current="true" className="font-semibold text-ink">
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
                    className={linkClass}
                  >
                    {name}
                  </a>
                }
              >
                <EditionLink
                  target={target}
                  checkAlternate={!toHome}
                  toHome={toHome}
                  className={linkClass}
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
