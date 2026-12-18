import type { ReactNode } from "react";

import { MediaFrame } from "@/components/ui/media-frame";
import { cn } from "@/lib/cn";
import type { MediaRatio } from "@/lib/media/ratio";

const marks = [
  "-start-2 -top-2 border-s border-t",
  "-end-2 -top-2 border-e border-t",
  "-start-2 -bottom-2 border-s border-b",
  "-end-2 -bottom-2 border-e border-b",
];

/** An image inside four corner crop marks, the Built way to show media. */
export function CropPlate({
  ratio,
  className,
  children,
}: {
  ratio: MediaRatio;
  className?: string;
  children: ReactNode;
}) {
  if (!children) return null;
  return (
    <div className={cn("relative", className)}>
      {marks.map((mark) => (
        <span key={mark} aria-hidden="true" className={cn("crop-mark", mark)} />
      ))}
      <MediaFrame ratio={ratio}>{children}</MediaFrame>
    </div>
  );
}
