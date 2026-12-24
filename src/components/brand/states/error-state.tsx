import { ArtPicture } from "@/components/brand/art/art-picture";
import type { ArtPictures, ArtTheme } from "@/lib/brand/art-files";
import errorFiles from "@/lib/brand/art-error.json";

import { ErrorArt } from "./error-art";

// The export writes this file beside the manifest: the one entry the error
// page needs, so its client code never carries the other pieces.
const { piece } = errorFiles as {
  piece: Record<ArtTheme, ArtPictures> | null;
};

/**
 * The error page's picture (spec 0021.1, AC-R11), or the drawing of spec 0020
 * until it is rendered. Loaded on its own, only when a page has failed.
 */
export function ErrorState() {
  return piece ? (
    <ArtPicture
      name="error"
      art={piece}
      sizes="(min-width: 64rem) 40rem, 100vw"
    />
  ) : (
    <ErrorArt />
  );
}
