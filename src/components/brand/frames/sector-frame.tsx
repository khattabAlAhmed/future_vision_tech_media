import type { CSSProperties } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import type { Rendering } from "@/components/brand/art/render";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { SeenEmblem } from "@/components/brand/emblems/seen-emblem";
import { SanityImage } from "@/components/media/sanity-image";
import { MediaFrame } from "@/components/ui/media-frame";
import { cn } from "@/lib/cn";
import type { ImageProjection } from "@/sanity/lib/image";

import { facetClip } from "./facet-clip";

// The sector art (spec 0020.2, AC-S7): the sector's CMS image in a fixed
// 4:3 facet frame, washed in two tones (teal and turquoise when drawn,
// coral and amber when lit). A sector with no image shows the door's
// emblem instead (spec 0021.1, AC-R10). Ready for the sector cards and pages
// (feature 25); the design page shows it today.

const clip = facetClip(4, 3, 0.08);

export function SectorFrame({
  image,
  rendering = "drawn",
  sizes = "(min-width: 48rem) 40vw, 100vw",
  className,
}: {
  image: ImageProjection | null | undefined;
  rendering?: Rendering;
  sizes?: string;
  className?: string;
}) {
  if (image?.image?.asset) {
    return (
      <MediaFrame ratio="4/3" clip={clip} className={className}>
        <span className={`sector-wash sector-wash-${rendering}`}>
          <SanityImage image={image} ratio="4/3" sizes={sizes} />
        </span>
      </MediaFrame>
    );
  }
  return (
    <div
      className={cn(
        "frame-clip grid aspect-[4/3] place-items-center bg-surface",
        className,
      )}
      style={{ "--frame-cut": clip.cut } as CSSProperties}
    >
      <ArtTrigger className="w-full">
        {rendering === "lit" ? <SeenEmblem small /> : <BuiltEmblem small />}
      </ArtTrigger>
    </div>
  );
}
