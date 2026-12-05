import "server-only";

import { stegaClean } from "next-sanity";

import type { Locale, Market } from "@/lib/i18n/editions";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { gulfPageQuery } from "@/sanity/lib/queries";

/** Every `_type` the Gulf clients page reads (spec 0018). */
export const gulfTags = ["siteSettings"];

/** The published Gulf clients page data. */
export async function readGulf(locale: Locale, market: Market) {
  const data = await fetchSanity({
    query: gulfPageQuery,
    params: listParams(locale, market, "published"),
    tags: gulfTags,
    perspective: "published",
    stega: false,
  });
  return stegaClean(data);
}

/** The editor's draft (stega encoded), read only in DraftSwap's draft branch. */
export function readDraftGulf(
  locale: Locale,
  market: Market,
  options: DynamicFetchOptions,
) {
  return fetchSanity({
    query: gulfPageQuery,
    params: listParams(locale, market, options.perspective),
    tags: gulfTags,
    ...options,
  });
}
