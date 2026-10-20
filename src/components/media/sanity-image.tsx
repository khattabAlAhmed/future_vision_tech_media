import Image from "next/image";

import type { MediaRatio } from "@/lib/media/ratio";
import { sanityImageSrc, type ImageProjection } from "@/sanity/lib/image";

export interface SanityImageProps {
  /** An `imageProjection` result. */
  image: ImageProjection | null | undefined;
  /** The same key the wrapping `MediaFrame` gets. */
  ratio: MediaRatio;
  /** How wide the image shows at each breakpoint; the page knows its layout. */
  sizes: string;
  /** The page's one LCP image: eager, high priority. Everything else is lazy. */
  lcp?: boolean;
  /** Overrides the content alt (players and clips pass `""`). */
  alt?: string;
  className?: string;
}

/**
 * Every Sanity image on the site (spec 0007, AC-2 to AC-4). Server rendered
 * and the same for every visitor: Sanity's CDN resizes it through the
 * loader, and a blurred preview holds the box while it loads. No asset
 * renders nothing.
 */
export function SanityImage({
  image,
  ratio,
  sizes,
  lcp = false,
  alt,
  className,
}: SanityImageProps) {
  const src = sanityImageSrc(image?.image, ratio);
  if (!image || !src) return null;

  const lqip = image.lqip ?? null;

  return (
    <Image
      src={src}
      alt={alt ?? (image.decorative === true ? "" : (image.alt ?? ""))}
      fill
      sizes={sizes}
      className={className}
      {...(lcp
        ? { loading: "eager" as const, fetchPriority: "high" as const }
        : { loading: "lazy" as const })}
      {...(lqip ? { placeholder: "blur" as const, blurDataURL: lqip } : {})}
    />
  );
}
