import type { CSSProperties } from "react";

import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge, go, meet } from "@/components/brand/art/geometry";
import {
  facet,
  fromLogo,
  leader,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";
import { vCorners } from "@/components/hero/v3d/geometry";

import {
  logoEye,
  moved,
  solidFacets,
  WayHome,
  type StateArtProps,
} from "./parts";

// The error scene (spec 0020.4, AC-Y1): the logo whole but for one facet,
// the right wing, cracked across along the V's 63.3 and 142.0 degree edges.
// The broken tip has slid away and three splinters hang in the gap. The
// cracked facet is the logo's own facet drawn twice, each half cut by a CSS
// clip path along the crack. At full the tip eases back to the crack and
// away again; at light it breaks once; at still it rests broken.

const CENTER: ArtPoint = [306, 262];
const SCALE = 244;
const CRACKED = 2;
const at = fromLogo(CENTER, SCALE);

/** Where the broken tip rests, along the wing's own top edge. */
export const errorOffset: ArtPoint = go([0, 0], edge.b, 62);

const valley = at(vCorners.valley);
const tip = at(vCorners.rightTip);
const point = at(vCorners.point);

/** The crack, from the wing's top edge to its inner edge, a jog between. */
const crackStart = go(valley, edge.b, 128);
const jogStart = go(crackStart, edge.c, -46);
const jogEnd = go(jogStart, edge.f, -26);
const innerAngle =
  (Math.atan2(point[1] - tip[1], tip[0] - point[0]) * 180) / Math.PI;
const crackEnd = meet(jogEnd, edge.c, point, innerAngle);
export const crack: readonly ArtPoint[] = [
  crackStart,
  jogStart,
  jogEnd,
  crackEnd,
];

/** The two halves as clip paths, in percent of the facet's own box. */
function halves(): { root: string; tip: string } {
  const xs = [valley, tip, point].map(([x]) => x);
  const ys = [valley, tip, point].map(([, y]) => y);
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const percent = ([x, y]: ArtPoint) =>
    `${(((x - left) / width) * 100).toFixed(1)}% ${(((y - top) / height) * 100).toFixed(1)}%`;
  // Past the facet's own edges, so only the crack cuts it.
  const above = go(crackStart, edge.c, 60);
  const below = go(crackEnd, edge.c, -60);
  const line = [above, ...crack, below];
  const cut = (corners: readonly ArtPoint[]) =>
    `polygon(${[...line, ...corners].map(percent).join(",")})`;
  return {
    root: cut([
      [below[0], top + height + 40],
      [left - 40, top + height + 40],
      [left - 40, above[1]],
    ]),
    tip: cut([
      [left + width + 40, below[1]],
      [left + width + 40, top - 40],
      [above[0], top - 40],
    ]),
  };
}

/** A splinter: two of the V's edges closed by a level or upright one. */
function splinter(
  from: ArtPoint,
  size: number,
  [a, b]: readonly [number, number],
  fill: "light" | "dark",
  order: number,
): ArtShape {
  const second = go(from, a, size);
  return facet([from, second, meet(from, b, second, 90)], {
    fill,
    part: "splinter",
    order,
  });
}

export function shapes(): ArtShape[] {
  const facets = solidFacets(CENTER, SCALE, [], 1);
  const cracked = facets[CRACKED];
  if (!cracked) throw new Error("The V has no facet to crack");
  const middle = go(crackStart, edge.b, 26);
  return [
    logoEye(CENTER, SCALE, 0),
    ...facets.filter((_, i) => i !== CRACKED),
    { ...cracked, part: "root", order: 2 },
    { ...moved(cracked, errorOffset), part: "tip", order: 3 },
    leader(crack, { part: "crack", order: 4 }),
    splinter(go(middle, 90, 34), 52, [edge.c, edge.a], "light", 5),
    splinter(go(middle, 112, 104), 34, [edge.a, edge.f], "dark", 6),
  ];
}

export function ErrorArt({ rendering = "drawn", className }: StateArtProps) {
  const cut = halves();
  return (
    <ArtFrame
      name="error"
      layer="scene"
      rendering={rendering}
      className={className}
    >
      <WayHome
        offsets={[errorOffset]}
        style={{ "--root": cut.root, "--tip": cut.tip } as CSSProperties}
      >
        <ArtShapes shapes={shapes()} rendering={rendering} />
      </WayHome>
    </ArtFrame>
  );
}
