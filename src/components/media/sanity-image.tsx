import Image from "next/image";
import type { CSSProperties } from "react";

import type { MediaRatio } from "@/lib/media/ratio";
import { sanityImageSrc, type ImageProjection } from "@/sanity/lib/image";
import { sanityImageAt } from "@/sanity/lib/image-width";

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
  /**
   * The only widths to offer, smallest first, for a small lazy image the
   * shell repeats on every page: a plain image with a short `srcset`, inside
   * the header, whose sprite holds the blur (`.blur-preview`, globals.css).
   */
  widths?: readonly number[];
}

/** One `srcset` entry per width, up to the first the asset cannot fill. */
function shortSrcSet(src: string, widths: readonly number[]) {
  const full = Number(new URL(src).searchParams.get("w"));
  const fits = widths.filter((width) => width < full);
  const list = fits.length < widths.length ? [...fits, full] : fits;
  const files = list.map((width) => ({
    width,
    url: sanityImageAt(src, width),
  }));
  return {
    src: files.at(-1)?.url ?? src,
    srcSet: files.map(({ url, width }) => `${url} ${width}w`).join(", "),
  };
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
  widths,
}: SanityImageProps) {
  const src = sanityImageSrc(image?.image, ratio);
  if (!image || !src) return null;

  const lqip = image.lqip ?? null;
  const text = alt ?? (image.decorative === true ? "" : (image.alt ?? ""));

  if (widths) {
    return (
      <span
        className="blur-preview"
        style={
          lqip ? ({ "--lqip": `url(${lqip})` } as CSSProperties) : undefined
        }
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- next/image
            writes 12 widths and its own blur, about 4 KB an image. */}
        <img
          alt={text}
          loading="lazy"
          decoding="async"
          sizes={sizes}
          {...shortSrcSet(src, widths)}
          className={className}
        />
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={text}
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
