import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { SeenEmblem } from "@/components/brand/emblems/seen-emblem";
import { isServiceGlyph } from "@/lib/brand/glyph-names";

/** Whether a service's glyph has a scene to show. */
export const hasScene = isServiceGlyph;

/** How wide the picture shows in the service pages' hero. */
const heroSizes = "(min-width: 88rem) 42rem, (min-width: 64rem) 47vw, 100vw";

/**
 * A service's scene, picked by `service.glyph` (spec 0021.1, AC-R7), inside
 * the in view trigger. A service with no scene of its own shows its door's
 * emblem when `side` is given, and nothing without it.
 */
export function ServiceScene({
  glyph,
  side,
  sizes = heroSizes,
  className,
}: {
  glyph: string | null | undefined;
  /** The service's door, for a service with no scene (spec 0021, data table). */
  side?: "built" | "seen";
  /** An `<img sizes>` value, where the picture shows at another width. */
  sizes?: string;
  className?: string;
}) {
  const Emblem = side === "seen" ? SeenEmblem : BuiltEmblem;
  if (!isServiceGlyph(glyph) && !side) return null;
  return (
    <ArtTrigger className={className}>
      {isServiceGlyph(glyph) ? (
        <RenderedArt piece={glyph} sizes={sizes} />
      ) : (
        <Emblem sizes={sizes} />
      )}
    </ArtTrigger>
  );
}
