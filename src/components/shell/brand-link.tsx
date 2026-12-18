import Link from "next/link";

import { LogoMark } from "@/components/brand/logo-mark";
import { cn } from "@/lib/cn";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { compactBrand } from "@/lib/nav/nav";

import type { ShellSettings } from "./shell-data";

/**
 * The brand link home (spec 0009, AC-14): the logo mark, drawn inline from
 * the logo geometry (no image request, crisp at any size, follows the
 * brand tokens), beside the short name in the display face, shortened
 * below `sm`. The compact form (the island) is the mark alone. The link's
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
      <LogoMark
        className={cn("w-auto shrink-0", compact ? "h-7 px-1" : "h-9")}
      />
      {compact || !brand ? (
        <span className="sr-only">{name}</span>
      ) : (
        <>
          <span aria-hidden="true" className="sm:hidden">
            {compactBrand(brand)}
          </span>
          <span className="max-sm:sr-only">{brand}</span>
        </>
      )}
    </Link>
  );
}
