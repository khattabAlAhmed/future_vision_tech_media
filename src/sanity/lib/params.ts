import type { LivePerspective } from "next-sanity/live";

import type { Locale } from "@/app/(site)/locales";

/** The site version: `ye` for the default routes, `sa` for /sa (feature 4). */
export type Market = "ye" | "sa";

export interface ListParams {
  locale: Locale;
  market: Market;
  includeHidden: boolean;
}

// Params every list query declares. Hidden items show only outside the
// published perspective (draft mode), so the public cache key stays shared.
export function listParams(
  locale: Locale,
  market: Market,
  perspective: LivePerspective,
): ListParams {
  return { locale, market, includeHidden: perspective !== "published" };
}
