import type { CSSProperties, ReactNode } from "react";

import { cn } from "@/lib/cn";
import { ratioValue, type MediaRatio } from "@/lib/media/ratio";

export interface MediaFrameProps {
  ratio: MediaRatio;
  /** Cut the inline end, block start corner (the V facet). */
  facet?: boolean;
  /**
   * A facet frame from `facetClip()` (spec 0020.2, AC-S8): with `hover`,
   * the corners cut only while the card is hovered, at the full level.
   */
  clip?: { rest: string; cut: string; hover?: boolean };
  className?: string;
  /** An image or video. Nothing given renders nothing, never an empty box. */
  children?: ReactNode;
}

/**
 * A fixed ratio box for media, so nothing shifts while it loads. Only the
 * inner media layer clips (overflow and the facet cut); the frame itself
 * never hides a focus ring. The ratio comes from the same map `SanityImage`
 * crops with (spec 0007), so the crop always fits the box.
 */
export function MediaFrame({
  ratio,
  facet = false,
  clip,
  className,
  children,
}: MediaFrameProps) {
  if (children === null || children === undefined || children === false) {
    return null;
  }

  return (
    <div
      className={cn("relative w-full", facet && "facet facet-lg", className)}
      style={{ aspectRatio: ratioValue[ratio] }}
    >
      <div
        className={cn(
          "absolute inset-0 overflow-hidden bg-surface-raised *:size-full *:object-cover",
          facet && "[clip-path:var(--facet-shape)]",
          clip && (clip.hover ? "frame-clip-hover" : "frame-clip"),
        )}
        style={
          clip
            ? ({
                "--frame-rest": clip.rest,
                "--frame-cut": clip.cut,
              } as CSSProperties)
            : undefined
        }
      >
        {children}
      </div>
    </div>
  );
}
