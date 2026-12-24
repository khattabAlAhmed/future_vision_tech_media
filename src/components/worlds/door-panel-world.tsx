import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { SeenEmblem } from "@/components/brand/emblems/seen-emblem";

/**
 * A home door panel's mini world (spec 0019.1, AC-D17; spec 0021.1, AC-R7):
 * the Built emblem on the measured grid, and the Seen emblem in a dark
 * letterbox (dark even on a light page, so its light shows). The picture's
 * edges melt, so it fills the panel's height. Decorative.
 */
export function DoorPanelWorld({ side }: { side: "built" | "seen" }) {
  if (side === "built") {
    return (
      <div
        aria-hidden="true"
        data-door="built"
        className="measured-grid relative grid aspect-[16/10] grid-cols-1 grid-rows-1 place-items-center overflow-hidden border border-line-subtle bg-surface"
      >
        <ArtTrigger className="aspect-[4/3] h-full">
          <BuiltEmblem small />
        </ArtTrigger>
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      data-door="seen"
      data-tone="dark"
      className="seen-accent letterbox relative grid aspect-[16/10] grid-cols-1 grid-rows-1 place-items-center overflow-hidden bg-surface [--letterbox-bar:0.75rem]"
    >
      <ArtTrigger className="aspect-[4/3] h-full">
        <SeenEmblem small />
      </ArtTrigger>
    </div>
  );
}
