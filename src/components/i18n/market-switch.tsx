import { Suspense, type ReactNode } from "react";

import { getEdition } from "@/lib/i18n/current";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import { getDictionary } from "@/lib/i18n/dictionary";
import {
  editionFor,
  editions,
  markets,
  type Edition,
} from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { EditionLink } from "./edition-link";

/**
 * A link to the same page on another market, or its home when the page has
 * no version there. The fallback is the home link, so the shared layout
 * stays prerendered (spec 0009, AC-8).
 */
export function MarketLink({
  target,
  className,
  children,
}: {
  target: Edition;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Suspense
      fallback={
        <a
          href={editionPath(target)}
          hrefLang={editions[target].hreflang}
          className={className}
        >
          {children}
        </a>
      }
    >
      <EditionLink target={target} checkAlternate className={className}>
        {children}
      </EditionLink>
    </Suspense>
  );
}

// Both market names in the page language: the current one as text, the other
// as a link to the same page on that market (or its home when the page has
// no version there).
export async function MarketSwitch({ className }: { className?: string }) {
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
          return (
            <li key={item}>
              {item === market ? (
                <span aria-current="true" className="font-semibold text-ink">
                  {name}
                </span>
              ) : (
                <MarketLink
                  target={editionFor(locale, item)}
                  className={linkClass}
                >
                  {name}
                </MarketLink>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
