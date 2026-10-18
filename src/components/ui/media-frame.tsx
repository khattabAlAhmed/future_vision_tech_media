import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

const ratioClass = {
  "16/9": "aspect-video",
  "4/3": "aspect-[4/3]",
  "1/1": "aspect-square",
  "3/4": "aspect-[3/4]",
} as const;

export interface MediaFrameProps {
  ratio: keyof typeof ratioClass;
  /** Cut the inline end, block start corner (the V facet). */
  facet?: boolean;
  className?: string;
  /** An image or video. Nothing given renders nothing, never an empty box. */
  children?: ReactNode;
}

/**
 * A fixed ratio box for media, so nothing shifts while it loads. Only the
 * inner media layer clips (overflow and the facet cut); the frame itself
 * never hides a focus ring.
 */
export function MediaFrame({
  ratio,
  facet = false,
  className,
  children,
}: MediaFrameProps) {
  if (children === null || children === undefined || children === false) {
    return null;
  }

  return (
    <div
      className={cn(
        "relative w-full",
        ratioClass[ratio],
        facet && "facet facet-lg",
        className,
      )}
    >
      <div
        className={cn(
          "absolute inset-0 overflow-hidden bg-surface-raised *:size-full *:object-cover",
          facet && "[clip-path:var(--facet-shape)]",
        )}
      >
        {children}
      </div>
    </div>
  );
}
