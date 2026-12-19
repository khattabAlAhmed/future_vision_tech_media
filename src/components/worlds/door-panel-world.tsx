import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { SeenEmblem } from "@/components/brand/emblems/seen-emblem";

/**
 * A home door panel's mini world (spec 0019.1, AC-D17; spec 0020.2, AC-S4):
 * the measured grid and the Built emblem's small variant for Built (drawn),
 * a small dark letterbox holding the Seen emblem's small variant for Seen
 * (lit, even on the shared home page, spec 0020 AC-2). Each piece draws or
 * lights in when it comes into view. Decorative.
 */
export function DoorPanelWorld({ side }: { side: "built" | "seen" }) {
  if (side === "built") {
    return (
      <div
        aria-hidden="true"
        data-door="built"
        className="measured-grid relative grid aspect-[16/7] place-items-center border border-line-subtle"
      >
        <ArtTrigger className="w-2/5">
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
      className="seen-accent letterbox relative grid aspect-[16/7] place-items-center [--letterbox-bar:0.75rem]"
    >
      <ArtTrigger className="w-2/5">
        <SeenEmblem small />
      </ArtTrigger>
    </div>
  );
}
