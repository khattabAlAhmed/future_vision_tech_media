import type { MetadataRoute } from "next";

import {
  editionKeys,
  editions,
  markets as allMarkets,
  type Market,
} from "@/lib/i18n/editions";
import { buildAlternates, editionPath, marketsFor } from "@/lib/i18n/paths";

import { fixedRouteLive, type SeoRoute } from "./routes";

/** One published, visible item of a content type, as `seoRoutesQuery` returns it. */
export interface SeoRouteItem {
  slug: string | null;
  market: "all" | Market | null;
  _updatedAt: string;
  title?: string | null;
  summary?: string | null;
}

export interface SeoRoutesData {
  fixed: readonly { _id: string; _updatedAt: string }[];
  listings: string | null;
  /** Content items by `_type`, from each content entry's list in the query. */
  items?: Readonly<Record<string, readonly SeoRouteItem[] | undefined>>;
  /** Pages whose content is not a list, by name: true when it exists. */
  present?: Readonly<Record<string, boolean | null | undefined>>;
}

/** The newest of some ISO timestamps, or undefined when there is none. */
function newest(
  dates: readonly (string | null | undefined)[],
): string | undefined {
  const known = dates.filter((date): date is string => Boolean(date));
  if (known.length === 0) return undefined;
  return known.reduce((a, b) => (Date.parse(b) > Date.parse(a) ? b : a));
}

/** `lastmod` of a fixed page: its singletons and, for a listing, its newest item. */
export function fixedLastModified(
  route: Extract<SeoRoute, { kind: "fixed" }>,
  data: SeoRoutesData,
): string | undefined {
  return newest([
    ...data.fixed
      .filter((doc) => route.lastModifiedIds.includes(doc._id))
      .map((doc) => doc._updatedAt),
    route.lastModifiedTypes?.length ? data.listings : null,
  ]);
}

function entriesFor(
  path: string,
  markets: readonly Market[],
  lastModified: string | undefined,
  origin: string,
): MetadataRoute.Sitemap {
  return editionKeys
    .filter((edition) => markets.includes(editions[edition].market))
    .map((edition) => {
      const { languages } = buildAlternates(edition, path, markets);
      return {
        url: `${origin}${editionPath(edition, path)}`,
        ...(lastModified ? { lastModified } : {}),
        alternates: {
          languages: Object.fromEntries(
            Object.entries(languages ?? {}).map(([lang, href]) => [
              lang,
              `${origin}${String(href)}`,
            ]),
          ),
        },
      };
    });
}

/**
 * sitemap.xml (spec 0006, AC-6), pure: one URL per page per edition where it
 * exists, its own hreflang set as alternates (the same `buildAlternates`
 * output the page uses), and `lastmod` from the newest document its registry
 * entry names, left out when none exists. No changefreq, no priority. `data`
 * holds published, visible items only.
 */
export function buildSitemap(
  routes: readonly SeoRoute[],
  data: SeoRoutesData,
  origin: string,
): MetadataRoute.Sitemap {
  return routes.flatMap((route) => {
    if (route.kind === "fixed") {
      if (!fixedRouteLive(route, data)) return [];
      return entriesFor(
        route.path,
        route.markets ?? allMarkets,
        fixedLastModified(route, data),
        origin,
      );
    }
    return (data.items?.[route.type] ?? []).flatMap((item) =>
      item.slug
        ? entriesFor(
            route.path(item.slug),
            marketsFor(item.market ?? "all", route.type),
            item._updatedAt,
            origin,
          )
        : [],
    );
  });
}
