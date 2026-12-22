import { ArtFrame } from "@/components/brand/art/art-frame";
import type { ArtShape } from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";

import { solidFacets, type StateArtProps } from "./parts";

// The loader (spec 0020.4, AC-Y4): the V's four facets lighting in the
// logo's order, on the 48 unit mark board. At light they light once; at
// still the whole V rests at 60%, beside the loading text its caller shows.

export function shapes(): ArtShape[] {
  return solidFacets([24, 23], 22);
}

export function Loader({ rendering = "drawn", className }: StateArtProps) {
  return (
    <ArtFrame
      name="loader"
      layer="mark"
      rendering={rendering}
      className={className ?? "size-12"}
    >
      <ArtShapes shapes={shapes()} rendering={rendering} decimals={2} />
    </ArtFrame>
  );
}
