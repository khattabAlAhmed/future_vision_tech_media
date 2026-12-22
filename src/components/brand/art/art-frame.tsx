import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/cn";

import { boardOf, sceneCrop, type ArtLayer } from "./kit";
import type { Rendering } from "./render";

export interface ArtFrameProps {
  /** The piece's name, written as `data-art` (and the `art-<name>` class). */
  name: string;
  layer: ArtLayer;
  rendering: Rendering;
  /** Show a scene as its 320 by 320 card crop (spec 0020.2, AC-S3). */
  crop?: boolean;
  /** A tighter window on the board, for a piece's small variant. */
  window?: { x: number; y: number; width: number; height: number };
  /** Accessible name. Without it the art is decoration and hidden. */
  label?: string;
  /** Art with geography or a fixed drawing direction keeps LTR anchors. */
  fixedDirection?: boolean;
  /** Below the first screen: skip its paint until it nears the viewport. */
  deferred?: boolean;
  className?: string;
  children: ReactNode;
}

/**
 * The wrapper every piece of art renders in (spec 0020.1, AC-K3): a size
 * container (so in art labels hide below 640px, spec 0020 AC-3) around the
 * `<svg>`, which carries the board's viewBox, the rendering class and the
 * in view state the server renders as `rest`. Server only.
 */
export function ArtFrame({
  name,
  layer,
  rendering,
  crop = false,
  window,
  label,
  fixedDirection = false,
  deferred = false,
  className,
  children,
}: ArtFrameProps) {
  const board = boardOf(layer);
  const box =
    window ??
    (crop && layer === "scene" ? sceneCrop : { x: 0, y: 0, ...board });
  const style: CSSProperties = deferred
    ? {
        contentVisibility: "auto",
        containIntrinsicSize: `auto ${box.width}px auto ${box.height}px`,
        // The skipped box keeps the drawing's shape at any width, so the
        // page does not shift when it first paints (AC-3).
        aspectRatio: `${box.width} / ${box.height}`,
        minBlockSize: 0,
      }
    : {};
  return (
    <div className={cn("art-box", `art-box-${layer}`, className)} style={style}>
      <svg
        viewBox={`${box.x} ${box.y} ${box.width} ${box.height}`}
        width={box.width}
        height={box.height}
        data-art={name}
        data-art-state="rest"
        className={`art art-${rendering} art-${name}`}
        {...(fixedDirection ? { direction: "ltr" } : {})}
        {...(label
          ? { role: "img", "aria-label": label }
          : { "aria-hidden": true, focusable: false })}
      >
        {children}
      </svg>
    </div>
  );
}
