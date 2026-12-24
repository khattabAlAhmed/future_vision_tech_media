import { cn } from "@/lib/cn";
import {
  artSrcSet,
  artUrl,
  renderedPieces,
  type ArtTheme,
  type RenderedName,
} from "@/lib/brand/rendered-art";

const themes = ["dark", "light"] as const satisfies readonly ArtTheme[];

/**
 * A rendered picture (spec 0021.1, AC-R6): one `<picture>` for each theme.
 * CSS shows the one for the theme and tone it sits in (art.css); the other
 * has no box, so the browser never loads its lazy image. Wrap it in
 * `ArtTrigger` for the entrance. Server only.
 */
export function RenderedArt({
  piece,
  sizes,
  crop = false,
  label,
  className,
}: {
  piece: RenderedName;
  /** The width the picture shows at, as an `<img sizes>` value. */
  sizes: string;
  /** Show the middle square, for cards. */
  crop?: boolean;
  /** Accessible name, only when the art says what the text does not. */
  label?: string;
  className?: string;
}) {
  const art = renderedPieces[piece];
  const { width, height } = art.dark.webp;
  return (
    <div
      data-art={piece}
      data-art-state="rest"
      className={cn("rendered-art", crop && "rendered-art-crop", className)}
      style={crop ? undefined : { aspectRatio: `${width} / ${height}` }}
    >
      {themes.map((theme) => (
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
            decoding="async"
          />
        </picture>
      ))}
    </div>
  );
}
