import type { ImageProjection } from "@/sanity/lib/image";

import { BlueprintV } from "./built/blueprint-v";
import { Iris } from "./seen/iris";

/**
 * A home door panel's mini world (spec 0019.1, AC-D17): the measured grid
 * and a small blueprint V for Built (amber), a small dark letterbox with the
 * Seen still or the drawn eye behind a small iris for Seen (coral). At full,
 * hovering or focusing the panel (`.door-world`) draws the V or opens the
 * iris; otherwise it is finished. Decorative.
 */
export function DoorPanelWorld({
  side,
  image,
}: {
  side: "built" | "seen";
  image?: ImageProjection | null;
}) {
  if (side === "built") {
    return (
      <div
        aria-hidden="true"
        data-door="built"
        className="measured-grid relative grid aspect-[16/7] place-items-center border border-line-subtle"
      >
        <BlueprintV labels={false} className="w-2/5" />
      </div>
    );
  }
  return (
    <div
      aria-hidden="true"
      data-door="seen"
      data-tone="dark"
      className="seen-accent letterbox relative aspect-[16/7] [--letterbox-bar:0.75rem]"
    >
      <Iris image={image} small sizes="(min-width: 64rem) 40vw, 90vw" />
    </div>
  );
}
