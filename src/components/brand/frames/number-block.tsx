import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { isRendered } from "@/lib/brand/rendered-art";

import { NumberFacet } from "./number-facet";

/** The blocks there are: one for each door, and one for neither. */
export type NumberTone = "built" | "seen" | "neutral";

/**
 * The block of cast glass behind a shared number (spec 0021.1, AC-R9). The
 * number stays plain text in front of it, and the CSS (art.css) keeps the
 * block faint enough to read over. Shows the drawn facet of spec 0020 until
 * the block is rendered. Its parent is `relative isolate`.
 */
export function NumberBlock({ tone = "neutral" }: { tone?: NumberTone }) {
  const piece: string = `number-${tone}`;
  if (!isRendered(piece)) return <NumberFacet />;
  return (
    <ArtTrigger className="number-block">
      <RenderedArt piece={piece} sizes="9.25rem" />
    </ArtTrigger>
  );
}
