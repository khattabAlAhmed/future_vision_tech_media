import Link from "next/link";

import { LogoLockup } from "@/components/brand/logo-lockup";
import { SpriteLogo } from "@/components/ui/sprite";
import { cn } from "@/lib/cn";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { compactBrand } from "@/lib/nav/nav";

import type { ShellSettings } from "./shell-data";

/**
 * The brand link home (spec 0009, AC-14): the horizontal lockup (the logo
 * mark beside the short name in the display face). The header bar's own width
 * picks how much shows: the whole short name where the bar holds little else,
 * the name without its trade line beside the full nav and on phones, and the
 * mark alone when the text is very large. The compact form (the island) is
 * the mark alone. The link's name is always the short name (or "Home"
 * without settings), so hidden parts stay for screen readers.
 */
export function BrandLink({
  edition,
  settings,
  homeLabel,
  compact = false,
  className,
}: {
  /** The island's mark: the logo alone. */
  compact?: boolean;
  edition: Edition;
  settings: ShellSettings;
  homeLabel: string;
  className?: string;
}) {
  const brand = settings?.brandShort?.trim();
  const name = brand || homeLabel;
  const shortName = brand ? compactBrand(brand) : "";
  const trade = brand ? brand.slice(shortName.length).trim() : "";

  return (
    <Link
      href={editionPath(edition)}
      className={cn(
        "flex min-h-11 min-w-11 shrink-0 items-center gap-[0.3em] font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      {compact || !brand ? (
        <>
          <SpriteLogo
            className={cn("w-auto shrink-0", compact ? "h-7 px-1" : "h-9")}
          />
          <span className="sr-only">{name}</span>
        </>
      ) : (
        <>
          <LogoLockup
            brand={shortName}
            mark={<SpriteLogo className="h-9 w-auto shrink-0" />}
            className="whitespace-nowrap @max-[20rem]/header:[&>span]:sr-only"
          />
          {trade ? (
            <span className="whitespace-nowrap @max-2xl/header:sr-only @nav/header:sr-only">
              {trade}
            </span>
          ) : null}
        </>
      )}
    </Link>
  );
}
