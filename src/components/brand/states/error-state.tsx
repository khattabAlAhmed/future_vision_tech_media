import { ArtPicture } from "@/components/brand/art/art-picture";
import errorFiles from "@/lib/brand/art-error.json";

/**
 * The error page's picture (spec 0021.1, AC-R11), loaded on its own, only
 * when a page has failed. The export writes this one entry beside the
 * manifest, so the error page's client code never carries the other pieces.
 */
export function ErrorState() {
  return (
    <ArtPicture
      name="error"
      art={errorFiles.piece}
      sizes="(min-width: 64rem) 40rem, 100vw"
    />
  );
}
