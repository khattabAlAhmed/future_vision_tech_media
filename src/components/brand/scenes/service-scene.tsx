import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { sceneComponents } from "@/components/brand/art/registry";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import type { SceneProps } from "./parts";

const isScene = (glyph: string): glyph is ServiceGlyph =>
  Object.hasOwn(sceneComponents, glyph);

/** Whether a service's glyph has a scene to show. */
export function hasScene(glyph: string | null | undefined): boolean {
  return Boolean(glyph && isScene(glyph));
}

/**
 * A service's scene, picked by `service.glyph` (spec 0020.2, AC-S4), inside
 * the in view trigger. Renders nothing for a glyph with no scene. Each
 * scene keeps its own door's rendering (Built drawn, Seen lit) unless the
 * page passes one.
 */
export function ServiceScene({
  glyph,
  className,
  ...props
}: SceneProps & { glyph: string | null | undefined }) {
  if (!glyph || !isScene(glyph)) return null;
  const Scene = sceneComponents[glyph];
  return (
    <ArtTrigger className={className}>
      <Scene {...props} />
    </ArtTrigger>
  );
}
