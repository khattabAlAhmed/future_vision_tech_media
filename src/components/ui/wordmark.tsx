import { cn } from "@/lib/cn";
import { getEdition } from "@/lib/i18n/current";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { getSiteSettings } from "@/sanity/lib/site-settings";

/**
 * The brand name as text, from site settings in the page's language, until
 * the logo redraw. Renders nothing when it is missing or the read fails.
 * Follows drafts in draft mode. Wrap it in `<Suspense fallback={null}>`.
 */
export async function Wordmark({ className }: { className?: string }) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const settings = await getSiteSettings(locale, market, options);
  const brand = settings?.brandShort?.trim();
  if (!brand) return null;

  return (
    <span
      className={cn(
        "font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      {brand}
    </span>
  );
}
