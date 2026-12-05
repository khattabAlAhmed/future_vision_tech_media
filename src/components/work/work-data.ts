import "server-only";

import { stegaClean } from "next-sanity";

import type { Locale, Market } from "@/lib/i18n/editions";
import type { Side } from "@/lib/nav/nav";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { workListQuery, workPageQuery } from "@/sanity/lib/queries";
import type { ImageProjection } from "@/sanity/lib/image";

import type { WorkItem } from "./work-card";

/** Every `_type` the work pages read (spec 0013). */
export const workTags = ["work", "service", "sector", "client", "siteSettings"];

export const publishedOptions: DynamicFetchOptions = {
  perspective: "published",
  stega: false,
};

const isSide = (value: unknown): value is Side =>
  value === "built" || value === "seen";

/** What `workListQuery` gives per case study, published or draft (stega). */
export interface WorkListEntry {
  slug: string | null;
  title: string | null;
  summary: string | null;
  year: number | null;
  coverImage: ImageProjection | null;
  sides: readonly (string | null)[] | null;
  sectors: readonly { slug: string | null; title: string | null }[] | null;
  client: { name: string | null } | null;
}

/**
 * A listed case study as a card's data, or null when it has no slug or
 * title, so no card is ever empty. Values the markup or the filter matches
 * on (slug, sides, sector slugs) are cleaned of stega.
 */
export function toWorkItem(entry: WorkListEntry): WorkItem | null {
  const slug = stegaClean(entry.slug);
  if (!slug || !entry.title?.trim()) return null;
  const sides = new Set((entry.sides ?? []).map((side) => stegaClean(side)));
  return {
    slug,
    title: entry.title,
    summary: entry.summary,
    year: entry.year,
    coverImage: entry.coverImage,
    sides: (["built", "seen"] as const).filter(
      (side) => isSide(side) && sides.has(side),
    ),
    sectors: (entry.sectors ?? []).flatMap((sector) => {
      const sectorSlug = stegaClean(sector.slug);
      return sectorSlug && sector.title
        ? [{ slug: sectorSlug, title: sector.title }]
        : [];
    }),
    clientName: entry.client?.name ?? null,
  };
}

/** Every visible case study in dashboard order, Saudi first on `/sa`. */
export async function readWorkList(
  locale: Locale,
  market: Market,
  options: DynamicFetchOptions = publishedOptions,
): Promise<WorkItem[]> {
  const list = await fetchSanity({
    query: workListQuery,
    params: listParams(locale, market, options.perspective),
    tags: workTags,
    ...options,
  });
  return list.flatMap((entry) => {
    const item = toWorkItem(entry);
    return item ? [item] : [];
  });
}

/** One published case study, or null when the slug has no visible work. */
export async function readWork(locale: Locale, market: Market, slug: string) {
  const work = await fetchSanity({
    query: workPageQuery,
    params: { ...listParams(locale, market, "published"), slug },
    tags: workTags,
    ...publishedOptions,
  });
  return stegaClean(work);
}

/** The editor's draft (stega encoded), read only in DraftSwap's draft branch. */
export function readDraftWork(
  locale: Locale,
  market: Market,
  slug: string,
  options: DynamicFetchOptions,
) {
  return fetchSanity({
    query: workPageQuery,
    params: { ...listParams(locale, market, options.perspective), slug },
    tags: workTags,
    ...options,
  });
}
