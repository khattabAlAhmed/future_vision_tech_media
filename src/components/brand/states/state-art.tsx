import type { ComponentType } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { isRendered } from "@/lib/brand/rendered-art";

import { EmptyPlate } from "./empty-plate";
import { NotFoundArt } from "./not-found-art";
import type { StateArtProps } from "./parts";

// The page states a server component shows (spec 0021.1, AC-R11). The error
// page is a client component and has its own: `error-state.tsx`.

const drawings = {
  "not-found": NotFoundArt,
  empty: EmptyPlate,
} satisfies Record<string, ComponentType<StateArtProps>>;

/**
 * A state's picture inside its trigger, or the drawing of spec 0020 for one
 * that is not rendered yet.
 */
export function StateArt({
  state,
  sizes,
  className,
}: {
  state: keyof typeof drawings;
  /** The width the picture shows at, as an `<img sizes>` value. */
  sizes: string;
  className?: string;
}) {
  const Drawing = drawings[state];
  const piece: string = state;
  return (
    <ArtTrigger className={className}>
      {isRendered(piece) ? (
        <RenderedArt piece={piece} sizes={sizes} />
      ) : (
        <Drawing />
      )}
    </ArtTrigger>
  );
}
