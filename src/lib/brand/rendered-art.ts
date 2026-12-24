import type { ArtFile, ArtPictures } from "./art-files";
import manifest from "./art-manifest.json";

export * from "./art-files";

// The rendered pictures (spec 0021). The manifest is written by
// `npm run art:export`; a page names a piece and this answers with its files.

export interface RenderedPiece {
  /** The hash of the scene source the picture was drawn from. */
  source: string;
  dark: RenderedTheme;
  light: RenderedTheme;
  /** The copies the share images use, 1200 by 630, by reading direction. */
  share?: Record<"ltr" | "rtl", ArtFile>;
}

export interface RenderedTheme extends ArtPictures {
  samples: number;
  /** How much of the board the object fills on its longer side, 0 to 1. */
  fill: number;
  /** The largest gap between the picture's border and the page colour, of 255. */
  ground: number;
  /** Only the light that moves, on nothing (AC-R12). */
  moving?: ArtFile;
}

export type RenderedName = keyof typeof manifest.pieces;

export const renderedPieces: Record<RenderedName, RenderedPiece> =
  manifest.pieces;

/** Whether a piece has its rendered picture yet. */
export const isRendered = (
  name: string | null | undefined,
): name is RenderedName =>
  Boolean(name && Object.hasOwn(manifest.pieces, name));
