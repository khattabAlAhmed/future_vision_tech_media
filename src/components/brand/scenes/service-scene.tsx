import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { sceneComponents } from "@/components/brand/art/registry";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { SeenEmblem } from "@/components/brand/emblems/seen-emblem";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import type { SceneProps } from "./parts";

const isScene = (glyph: string): glyph is ServiceGlyph =>
  Object.hasOwn(sceneComponents, glyph);

/** Whether a service's glyph has a scene to show. */
export function hasScene(glyph: string | null | undefined): boolean {
  return Boolean(glyph && isScene(glyph));
}

// How wide the picture shows in the service pages' hero, and in a card, which
// shows all of it too (spec 0021.1, AC-R6).
const heroSizes = "(min-width: 88rem) 42rem, (min-width: 64rem) 47vw, 100vw";
const cardSizes = "14rem";

/**
 * A service's scene, picked by `service.glyph` (spec 0021.1, AC-R7), inside
 * the in view trigger. A service with no scene of its own shows its door's
 * emblem when `side` is given, and nothing without it.
 */
export function ServiceScene({
  glyph,
  className,
  sizes,
  side,
  crop,
}: SceneProps & {
  glyph: string | null | undefined;
  /** An `<img sizes>` value, where the picture shows at another width. */
  sizes?: string;
  /** The service's door, for a service with no scene (spec 0021, data table). */
  side?: "built" | "seen";
}) {
  if (!glyph || !isScene(glyph)) {
    if (!side) return null;
    const Emblem = side === "built" ? BuiltEmblem : SeenEmblem;
    return (
      <ArtTrigger className={className}>
        <Emblem sizes={sizes ?? heroSizes} />
      </ArtTrigger>
    );
  }
  return (
    <ArtTrigger className={className}>
      <RenderedArt
        piece={glyph}
        sizes={sizes ?? (crop ? cardSizes : heroSizes)}
      />
    </ArtTrigger>
  );
}
