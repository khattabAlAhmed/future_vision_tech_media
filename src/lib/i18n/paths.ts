import type { Metadata } from "next";

import {
  editionKeys,
  editions,
  isEdition,
  markets as allMarkets,
  type Edition,
  type Market,
} from "./editions";

// Pure path helpers (spec 0003). No file builds `/${edition}` by hand.

/** `path` is what follows the edition: `""` for home, else `/services/x`. */
export function editionPath(edition: Edition, path = ""): string {
  return `/${edition}${path}`;
}

/** The same public pathname on another edition. Falls back to that edition's home. */
export function swapEdition(pathname: string, target: Edition): string {
  const match = /^\/([^/?#]+)(.*)$/.exec(pathname);
  if (!match || !isEdition(match[1])) return editionPath(target);
  return editionPath(target, match[2] === "/" ? "" : match[2]);
}

/**
 * The markets where an item's detail page exists. Work proves skill, so a
 * case study shows on both markets whatever its own market setting.
 */
export function marketsFor(
  itemMarket: "all" | Market,
  type: string,
): readonly Market[] {
  if (type === "work" || itemMarket === "all") return allMarkets;
  return [itemMarket];
}

/**
 * Self canonical plus hreflang alternates for the editions on `markets`.
 * Paths are relative; the edition layout's `metadataBase` makes them absolute.
 */
export function buildAlternates(
  edition: Edition,
  path: string,
  markets: readonly Market[] = allMarkets,
): NonNullable<Metadata["alternates"]> {
  const languages: Record<string, string> = {};
  for (const key of editionKeys) {
    if (markets.includes(editions[key].market)) {
      languages[editions[key].hreflang] = editionPath(key, path);
    }
  }
  const fallback = markets.includes("ye") ? "ar" : "sa";
  languages["x-default"] = path === "" ? "/" : editionPath(fallback, path);

  return { canonical: editionPath(edition, path), languages };
}
