import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";

/** The blocks there are: one for each door, and one for neither. */
export type NumberTone = "built" | "seen" | "neutral";

/**
 * The block of cast glass behind a shared number (spec 0021.1, AC-R9). The
 * number stays plain text in front of it, and the CSS (art.css) keeps the
 * block faint enough to read over. Its parent is `relative isolate`.
 */
export function NumberBlock({ tone = "neutral" }: { tone?: NumberTone }) {
  return (
    <ArtTrigger className="number-block">
      <RenderedArt piece={`number-${tone}`} sizes="9.25rem" />
    </ArtTrigger>
  );
}
