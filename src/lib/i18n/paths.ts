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
 * The reserved not found page the 404 responses serve (spec 0003/0001):
 * that edition's own, or the bilingual one when no edition is known.
 */
export function notFoundPath(edition: Edition | null): string {
  return edition === null
    ? editionPath("ar", "/not-found/bilingual")
    : editionPath(edition, "/not-found");
}

export type PathKind =
  | { kind: "home" }
  | { kind: "pass" }
  | { kind: "redirect"; pathname: string }
  | { kind: "not-found"; edition: Edition | null };

// A likely guess for the Saudi English edition (spec 0003, AC-5). Exact and
// lowercase: any other casing stays a 404 like every wrong edition.
const saEnTypo = "/sa/en";

/**
 * What the proxy does with a page path. The first segment is taken raw (no
 * decoding), so `/%61r` and the empty segment of `//x` are not editions.
 * `internal` marks the proxy's own fetch of a reserved page, which always
 * passes, so a 404 never fetches twice. The `/sa/en` typo is checked before
 * the edition, since `sa` is one; the rest of the path is kept verbatim.
 */
export function classifyPath(pathname: string, internal: boolean): PathKind {
  if (pathname === "/") return { kind: "home" };
  if (internal) return { kind: "pass" };
  if (pathname === saEnTypo || pathname.startsWith(`${saEnTypo}/`)) {
    const rest = pathname.slice(saEnTypo.length).replace(/\/$/, "");
    return { kind: "redirect", pathname: editionPath("sa-en", rest) };
  }

  const [, first, ...rest] = pathname.split("/");
  if (!isEdition(first)) return { kind: "not-found", edition: null };

  const tail = rest.join("/").replace(/\/$/, "");
  if (tail === "not-found") return { kind: "not-found", edition: first };
  if (tail === "not-found/bilingual")
    return { kind: "not-found", edition: null };
  return { kind: "pass" };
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
