import "server-only";

import type { Locale, Market } from "@/lib/i18n/editions";

import { fetchSanity } from "./fetch";
import { siteSettingsQuery } from "./queries";

/**
 * Published site settings for one language and market, cached and refreshed
 * by the `siteSettings` tag. Returns `null` when the read fails, so a caller
 * such as the Wordmark renders nothing instead of breaking the page. Pages
 * that support draft mode keep calling `fetchSanity` with their own options.
 */
export async function getSiteSettings(locale: Locale, market: Market) {
  try {
    return await fetchSanity({
      query: siteSettingsQuery,
      params: { locale, market },
      tags: ["siteSettings"],
      perspective: "published",
      stega: false,
    });
  } catch (error) {
    console.error("Reading site settings failed.", error);
    return null;
  }
}
