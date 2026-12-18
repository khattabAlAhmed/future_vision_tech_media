import type { ReactNode } from "react";

import { MediaFrame } from "@/components/ui/media-frame";
import { cn } from "@/lib/cn";
import type { MediaRatio } from "@/lib/media/ratio";

/** A film frame between black letterbox bars (spec 0019.1, AC-D8, AC-D9). */
export function Letterbox({
  ratio,
  bar = "sm",
  className,
  children,
}: {
  ratio: MediaRatio;
  bar?: "sm" | "md";
  className?: string;
  children: ReactNode;
}) {
  if (!children) return null;
  return (
    <div
      className={cn(
        "letterbox",
        bar === "md" ? "[--letterbox-bar:1rem]" : "[--letterbox-bar:0.5rem]",
        className,
      )}
    >
      <MediaFrame ratio={ratio}>{children}</MediaFrame>
    </div>
  );
}
