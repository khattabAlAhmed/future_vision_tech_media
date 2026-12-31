import type { ReactNode } from "react";

import { cn } from "@/lib/cn";
import {
  artSrcSet,
  artThemes,
  artUrl,
  type ArtPictures,
  type ArtTheme,
} from "@/lib/brand/art-files";

/**
 * A rendered picture from its own files (spec 0021.1, AC-R6): one `<picture>`
 * for each theme. CSS shows the one for the theme and tone it sits in
 * (art.css); the other has no box, so the browser never loads its lazy image.
 * Pages use `RenderedArt`, which looks the files up. Only a client component,
 * which must not carry the whole manifest, hands them over itself.
 */
export function ArtPicture({
  name,
  art,
  sizes,
  label,
  className,
  lcp = false,
  children,
}: {
  /** The piece's name, for the CSS and the trigger. */
  name: string;
  art: Record<ArtTheme, ArtPictures>;
  /** The width the picture shows at, as an `<img sizes>` value. */
  sizes: string;
  /** Accessible name, only when the art says what the text does not. */
  label?: string;
  className?: string;
  /** The largest thing of the first screen: the browser asks for it first. */
  lcp?: boolean;
  /** Laid over the picture: an emblem's moving light. */
  children?: ReactNode;
}) {
  const { width, height } = art.dark.webp;
  return (
    <div
      data-art={name}
      data-art-state="rest"
      className={cn("rendered-art", className)}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      {artThemes.map((theme) => (
        <picture key={theme} className={`rendered-art-${theme}`}>
          <source
            type="image/avif"
            srcSet={artSrcSet(art[theme].avif)}
            sizes={sizes}
          />
          {/* next/image is set up for Sanity's CDN only; these files are
              already sized and encoded. */}
          <img
            src={artUrl(art[theme].webp)}
            width={width}
            height={height}
            alt={label ?? ""}
            loading="lazy"
            fetchPriority={lcp ? "high" : undefined}
            decoding="async"
          />
        </picture>
      ))}
      {children}
    </div>
  );
}
