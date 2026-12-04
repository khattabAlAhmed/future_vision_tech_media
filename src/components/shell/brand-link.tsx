import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import { cn } from "@/lib/cn";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { compactBrand } from "@/lib/nav/nav";

import type { ShellSettings } from "./shell-data";

/**
 * The brand link home (spec 0009, AC-14): the logo from site settings when
 * set, the short name in the display face otherwise, shortened below `sm`.
 * The link's name is always the short name (or "Home" without settings).
 */
export function BrandLink({
  edition,
  settings,
  homeLabel,
  compact = false,
  className,
}: {
  /** The island's mark: the logo, or the short name before ` | `. */
  compact?: boolean;
  edition: Edition;
  settings: ShellSettings;
  homeLabel: string;
  className?: string;
}) {
  const brand = settings?.brandShort?.trim();
  const name = brand || homeLabel;
  const logo = settings?.logo?.asset ? settings.logo : null;

  return (
    <Link
      href={editionPath(edition)}
      className={cn(
        "flex min-h-11 min-w-11 shrink-0 items-center gap-3 font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      {logo ? (
        <>
          <span className="relative block size-10 overflow-hidden">
            <SanityImage
              image={{ image: logo, alt: null, decorative: true, lqip: null }}
              ratio="1/1"
              sizes="40px"
              alt=""
            />
          </span>
          <span className="sr-only">{name}</span>
        </>
      ) : brand && compact ? (
        <>
          <span aria-hidden="true" className="px-2">
            {compactBrand(brand)}
          </span>
          <span className="sr-only">{brand}</span>
        </>
      ) : brand ? (
        <>
          <span aria-hidden="true" className="sm:hidden">
            {compactBrand(brand)}
          </span>
          <span className="max-sm:sr-only">{brand}</span>
        </>
      ) : (
        <span>{homeLabel}</span>
      )}
    </Link>
  );
}
