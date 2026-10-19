import type { SanityImageSource } from "@sanity/image-url";

import { urlFor } from "@/sanity/lib/image";

/** The image the SEO projections return: an asset with its hotspot and crop. */
export interface SeoImage {
  asset: { _ref: string } | null;
  hotspot?: unknown;
  crop?: unknown;
}

export const shareImageSize = { width: 1200, height: 630 } as const;

/**
 * The share card image (spec 0006, AC-2): 1200×630, cropped around the
 * hotspot, JPEG at quality 80, which every chat and social preview reads.
 * Null when the image holds no asset.
 */
export function shareImageUrl(image: SeoImage | null): string | null {
  if (!image?.asset) return null;
  // Drop empty hotspot and crop so the builder never reads a null.
  const source = Object.fromEntries(
    Object.entries(image).filter(([, value]) => value != null),
  ) as SanityImageSource;
  return urlFor(source)
    .width(shareImageSize.width)
    .height(shareImageSize.height)
    .fit("crop")
    .format("jpg")
    .quality(80)
    .url();
}
