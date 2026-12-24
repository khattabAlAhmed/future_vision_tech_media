import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { sceneComponents } from "@/components/brand/art/registry";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";
import { isRendered } from "@/lib/brand/rendered-art";

import type { SceneProps } from "./parts";

const isScene = (glyph: string): glyph is ServiceGlyph =>
  Object.hasOwn(sceneComponents, glyph);

/** Whether a service's glyph has a scene to show. */
export function hasScene(glyph: string | null | undefined): boolean {
  return Boolean(glyph && isScene(glyph));
}

// How wide the picture shows in the service pages' hero, and in a card. A
// card shows the middle square, so its picture is a third wider than the box.
const heroSizes = "(min-width: 88rem) 42rem, (min-width: 64rem) 47vw, 100vw";
const cardSizes = "14rem";

/**
 * A service's scene, picked by `service.glyph` (spec 0021.1, AC-R7), inside
 * the in view trigger: its rendered picture, or the drawing of spec 0020 for
 * a piece that is not rendered yet. Renders nothing for a glyph with no scene.
 */
export function ServiceScene({
  glyph,
  className,
  sizes,
  ...props
}: SceneProps & {
  glyph: string | null | undefined;
  /** An `<img sizes>` value, where the picture shows at another width. */
  sizes?: string;
}) {
  if (!glyph || !isScene(glyph)) return null;
  if (isRendered(glyph)) {
    return (
      <ArtTrigger className={className}>
        <RenderedArt
          piece={glyph}
          crop={props.crop}
          sizes={sizes ?? (props.crop ? cardSizes : heroSizes)}
        />
      </ArtTrigger>
    );
  }
  const Scene = sceneComponents[glyph];
  return (
    <ArtTrigger className={className}>
      <Scene {...props} />
    </ArtTrigger>
  );
}
