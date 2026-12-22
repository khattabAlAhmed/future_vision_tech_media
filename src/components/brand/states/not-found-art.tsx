import { ArtFrame } from "@/components/brand/art/art-frame";
import {
  fromLogo,
  leader,
  line,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";
import { vCorners } from "@/components/hero/v3d/geometry";

import { logoEye, solidFacets, WayHome, type StateArtProps } from "./parts";

// The 404 scene (spec 0020.4, AC-Y1): the V's four facets pulled off their
// places, each at the end of an amber rail that leads back to where it
// belongs in the V's outline. Only the eye stayed. At full the facets slide
// part of the way home and out again (art.css); at light they come apart
// once; at still they rest apart.

const CENTER: ArtPoint = [312, 252];
const SCALE = 196;
const at = fromLogo(CENTER, SCALE);

/** How far each facet lies from home, in the logo's facet order. */
export const notFoundOffsets: readonly ArtPoint[] = [
  [-62, 44],
  [-64, -92],
  [62, -78],
  [84, 40],
];

/** The corner each rail starts from: one its own facet does not cover. */
const railCorners = [
  vCorners.leftBase,
  vCorners.point,
  vCorners.valley,
  vCorners.rightBase,
] as const;

export function shapes(): ArtShape[] {
  const outline = [
    vCorners.leftTip,
    vCorners.leftBase,
    vCorners.point,
    vCorners.rightBase,
    vCorners.rightTip,
    vCorners.valley,
    vCorners.leftTip,
  ].map((corner) => at(corner));
  return [
    line(outline, { stroke: "line", part: "home", order: 0 }),
    logoEye(CENTER, SCALE, 1),
    ...notFoundOffsets.map(([dx, dy], i) => {
      const [x, y] = at(railCorners[i] ?? vCorners.point);
      return leader(
        [
          [x, y],
          [x + dx, y + dy],
        ],
        { part: "rail", order: 1 },
      );
    }),
    ...solidFacets(CENTER, SCALE, notFoundOffsets, 2),
  ];
}

export function NotFoundArt({ rendering = "drawn", className }: StateArtProps) {
  return (
    <ArtFrame
      name="not-found"
      layer="scene"
      rendering={rendering}
      className={className}
    >
      <WayHome offsets={notFoundOffsets}>
        <ArtShapes shapes={shapes()} rendering={rendering} />
      </WayHome>
    </ArtFrame>
  );
}
