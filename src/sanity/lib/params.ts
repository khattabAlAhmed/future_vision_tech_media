import type { LivePerspective } from "next-sanity/live";

import type { Locale, Market } from "@/lib/i18n/editions";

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
