import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import type { QueryParams } from "next-sanity";

import { sanityFetch, type DynamicFetchOptions } from "./live";

interface FetchSanityOptions<
  QueryString extends string,
> extends DynamicFetchOptions {
  query: QueryString;
  params?: QueryParams;
  /** The document `_type`s this query reads. The publish webhook refreshes by these. */
  tags: string[];
}

// The one cached read for Sanity content. Call it straight from a server
// component; do not wrap it in another 'use cache' function. Draft mode
// bypasses this cache on its own, so the same call serves editors fresh drafts.
export async function fetchSanity<const QueryString extends string>({
  query,
  params = {},
  tags,
  perspective,
  variant,
  stega,
}: FetchSanityOptions<QueryString>) {
  "use cache";
  cacheTag(...tags);
  cacheLife("max");

  const { data } = await sanityFetch({
    query,
    params,
    perspective,
    variant,
    stega,
    tags,
  });
  return data;
}
