import Link from "next/link";

import { LogoLockup } from "@/components/brand/logo-lockup";
import { LogoMark } from "@/components/brand/logo-mark";
import { cn } from "@/lib/cn";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import type { ShellSettings } from "./shell-data";

/**
 * The brand link home (spec 0009, AC-14): the horizontal lockup (the logo
 * mark beside the short name in the display face), shortened below `sm`. The compact form (the island) is the mark alone. The link's
 * name is always the short name (or "Home" without settings).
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

  return (
    <Link
      href={editionPath(edition)}
      className={cn(
        "flex min-h-11 min-w-11 shrink-0 items-center gap-3 font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      {compact || !brand ? (
        <>
          <LogoMark
            className={cn("w-auto shrink-0", compact ? "h-7 px-1" : "h-9")}
          />
          <span className="sr-only">{name}</span>
        </>
      ) : (
        <LogoLockup brand={brand} collapse />
      )}
    </Link>
  );
}
