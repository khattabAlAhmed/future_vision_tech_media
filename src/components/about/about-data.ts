import "server-only";

import { stegaClean } from "next-sanity";

import type { Locale, Market } from "@/lib/i18n/editions";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { aboutPageQuery } from "@/sanity/lib/queries";

/** Every `_type` the About page reads (spec 0014). */
export const aboutTags = ["siteSettings", "teamMember"];

/** The published About page data. */
export async function readAbout(locale: Locale, market: Market) {
  const data = await fetchSanity({
    query: aboutPageQuery,
    params: listParams(locale, market, "published"),
    tags: aboutTags,
    perspective: "published",
    stega: false,
  });
  return stegaClean(data);
}

/** The editor's draft (stega encoded), read only in DraftSwap's draft branch. */
export function readDraftAbout(
  locale: Locale,
  market: Market,
  options: DynamicFetchOptions,
) {
  return fetchSanity({
    query: aboutPageQuery,
    params: listParams(locale, market, options.perspective),
    tags: aboutTags,
    ...options,
  });
}
