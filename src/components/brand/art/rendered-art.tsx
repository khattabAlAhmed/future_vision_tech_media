import type { CSSProperties, ReactNode } from "react";

import { artThemes, artUrl } from "@/lib/brand/art-files";
import { renderedPieces, type RenderedName } from "@/lib/brand/rendered-art";

import { ArtPicture } from "./art-picture";

/**
 * A rendered picture by its piece's name (spec 0021.1, AC-R6). Wrap it in
 * `ArtTrigger` for the entrance. Server only: it reads the whole manifest.
 */
export function RenderedArt({
  piece,
  ...props
}: {
  piece: RenderedName;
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
  return <ArtPicture name={piece} art={renderedPieces[piece]} {...props} />;
}

/**
 * An emblem's moving light (spec 0021.1, AC-R12), to lay over its picture.
 * Only the address travels in the page: art.css makes it a background at the
 * full level alone, while the piece is in view, so no other level loads it.
 */
export function RenderedLight({ piece }: { piece: RenderedName }) {
  const art = renderedPieces[piece];
  return artThemes.map((theme) => {
    const { moving } = art[theme];
    return moving ? (
      <span
        key={theme}
        aria-hidden="true"
        className={`rendered-light rendered-art-${theme}`}
        style={
          { "--moving-light": `url("${artUrl(moving)}")` } as CSSProperties
        }
      />
    ) : null;
  });
}
