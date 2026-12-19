import type { ComponentType } from "react";

import type { Rendering } from "@/components/brand/art/render";
import { ArtTrigger } from "@/components/brand/art/art-trigger";
import type { Dictionary } from "@/lib/i18n/dictionary";

import { WebScene } from "./web";

interface SceneProps {
  words: Dictionary["art"];
  rendering?: Rendering;
  crop?: boolean;
  deferred?: boolean;
  className?: string;
}

/** The scenes drawn so far, by service glyph name (spec 0020.2, AC-S3). */
const sceneByGlyph: Partial<Record<string, ComponentType<SceneProps>>> = {
  web: WebScene,
};

/** Whether a service's glyph has a scene to show. */
export function hasScene(glyph: string | null | undefined): boolean {
  return Boolean(glyph && sceneByGlyph[glyph]);
}

/**
 * A service's scene, picked by `service.glyph` (spec 0020.2, AC-S4), inside
 * the in view trigger. Renders nothing for a glyph with no scene yet.
 */
export function ServiceScene({
  glyph,
  className,
  ...props
}: SceneProps & { glyph: string | null | undefined }) {
  const Scene = glyph ? sceneByGlyph[glyph] : undefined;
  if (!Scene) return null;
  return (
    <ArtTrigger className={className}>
      <Scene {...props} />
    </ArtTrigger>
  );
}
