import "server-only";

import type { Locale, Market } from "@/lib/i18n/editions";

import { fetchSanity } from "./fetch";
import type { DynamicFetchOptions } from "./live";
import { siteSettingsQuery } from "./queries";

const publishedOptions: DynamicFetchOptions = {
  perspective: "published",
  stega: false,
};

/**
 * Site settings for one language and market, cached and refreshed by the
 * `siteSettings` tag. Published by default; pass `getDynamicFetchOptions()`
 * so editors see their drafts in draft mode. Returns `null` when the read
 * fails, so a caller such as the Wordmark renders nothing instead of
 * breaking the page.
 */
export async function getSiteSettings(
  locale: Locale,
  market: Market,
  options: DynamicFetchOptions = publishedOptions,
) {
  try {
    return await fetchSanity({
      query: siteSettingsQuery,
      params: { locale, market },
      tags: ["siteSettings"],
      ...options,
    });
  } catch (error) {
    console.error("Reading site settings failed.", error);
    return null;
  }
}
