import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";

/**
 * The picture for a page or a list with nothing to show (spec 0021.1, AC-R11),
 * inside its trigger. For server components: the error page is a client one
 * and has its own, `error-state.tsx`.
 */
export function StateArt({
  state,
  sizes,
  className,
}: {
  state: "not-found" | "empty";
  /** The width the picture shows at, as an `<img sizes>` value. */
  sizes: string;
  className?: string;
}) {
  return (
    <ArtTrigger className={className}>
      <RenderedArt piece={state} sizes={sizes} />
    </ArtTrigger>
  );
}
