import {
  RenderedArt,
  RenderedLight,
} from "@/components/brand/art/rendered-art";

// How wide each emblem shows: half a page beside a heading, or in a panel.
const heroSizes = "(min-width: 64rem) 36rem, 100vw";
const smallSizes = "24rem";

export type EmblemName = "built-emblem" | "seen-emblem";

/**
 * A door's emblem (spec 0021.1): its rendered picture, and at full its moving
 * light over it (AC-R12). `small` only says the picture shows in a panel, so
 * the browser picks a lighter file. Wrap it in `ArtTrigger`.
 */
export function DoorEmblem({
  piece,
  small = false,
  sizes,
  className,
}: {
  piece: EmblemName;
  small?: boolean;
  sizes?: string;
  className?: string;
}) {
  return (
    <RenderedArt
      piece={piece}
      sizes={sizes ?? (small ? smallSizes : heroSizes)}
      className={className}
    >
      <RenderedLight piece={piece} />
    </RenderedArt>
  );
}
