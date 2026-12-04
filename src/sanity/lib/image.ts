import {
  createImageUrlBuilder,
  type SanityImageSource,
} from "@sanity/image-url";

import { imageRefSize } from "@/lib/media/asset-ref";
import { ratioValue, type MediaRatio } from "@/lib/media/ratio";
import { dataset, offlineApiHost, projectId } from "@/sanity/env";

const builder = createImageUrlBuilder({
  projectId,
  dataset,
  ...(offlineApiHost ? { baseUrl: offlineApiHost } : {}),
});

export function urlFor(source: SanityImageSource) {
  return builder.image(source);
}

/** The largest width any image is served at (spec 0007, AC-2). */
export const maxImageWidth = 2560;

/** What `imageProjection` returns: the image, its alt in the page language, and the blur. */
export interface ImageProjection {
  image: {
    asset: { _ref: string } | null;
    hotspot?: {
      x?: number;
      y?: number;
      width?: number;
      height?: number;
    } | null;
    crop?: {
      top?: number;
      bottom?: number;
      left?: number;
      right?: number;
    } | null;
  } | null;
  alt: string | null;
  decorative: boolean | null;
  lqip?: string | null;
}

/**
 * The cropped base URL at the largest size this image is served at: the
 * asset's own width capped at 2560, cut to the ratio around the hotspot. The
 * loader only ever picks a smaller width from it, so nothing is upscaled.
 * No asset (or an asset id with no size) gives null.
 */
export function sanityImageSrc(
  image: ImageProjection["image"] | undefined,
  ratio: MediaRatio,
): string | null {
  const ref = image?.asset?._ref;
  if (!image || !ref) return null;
  const size = imageRefSize(ref);
  if (!size) return null;
  const width = Math.min(size.width, maxImageWidth);
  return urlFor(image as SanityImageSource)
    .width(width)
    .height(Math.round(width / ratioValue[ratio]))
    .fit("crop")
    .auto("format")
    .url();
}
