import { MarketLink } from "@/components/i18n/market-switch";
import { SpriteIcon } from "@/components/ui/sprite";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n/dictionary";
import {
  editionFor,
  markets,
  type Locale,
  type Market,
} from "@/lib/i18n/editions";

/**
 * The header's market control (spec 0009, AC-8): a native disclosure whose
 * summary names the current market, and whose panel links the other one
 * (the same page there, or its home). Never a redirect by location.
 */
export function MarketMenu({
  locale,
  market,
  dictionary,
  className,
}: {
  locale: Locale;
  market: Market;
  dictionary: Dictionary;
  className?: string;
}) {
  return (
    <details className={cn("relative", className)}>
      <summary className="flex min-h-11 items-center gap-1.5 px-2 text-small whitespace-nowrap select-none">
        <span className="sr-only">{`${dictionary.marketSwitchLabel}: `}</span>
        {dictionary.market[market]}
        <SpriteIcon name="caret" size="xs" className="shell-caret" />
      </summary>
      <nav
        aria-label={dictionary.marketSwitchLabel}
        className="absolute end-0 top-full mt-2 min-w-48 border border-line-subtle bg-surface-raised p-2"
      >
        <ul>
          {markets
            .filter((item) => item !== market)
            .map((item) => (
              <li key={item}>
                <MarketLink
                  target={editionFor(locale, item)}
                  className={cn(
                    textLinkStyles({ tone: "ink", size: "small" }),
                    "flex min-h-11 items-center px-3",
                  )}
                >
                  {dictionary.market[item]}
                </MarketLink>
              </li>
            ))}
        </ul>
      </nav>
    </details>
  );
}
