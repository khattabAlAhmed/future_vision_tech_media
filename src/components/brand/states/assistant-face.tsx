import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";
import { vEye } from "@/components/hero/v3d/geometry";

import type { StateArtProps } from "./parts";

// The assistant's face (spec 0020.4, AC-Y5), for feature 23: an orb built
// from the logo's eye, its ring and its pupil with the cut highlight. Each
// state is its own drawing, so it still reads with no motion; at full each
// also moves (art.css). Decorative unless its caller names it.

export const assistantStates = [
  "idle",
  "listening",
  "thinking",
  "speaking",
] as const;

export type AssistantState = (typeof assistantStates)[number];

const CENTER: ArtPoint = [24, 24];
/** The pupil's radius at rest; its highlight keeps the logo's place. */
const PUPIL = 7.5;

function pupil(
  radius: number,
  [fill, cut]: readonly [ArtFill, ArtFill] = ["light", "dark"],
): ArtShape {
  const scale = radius / vEye.pupil.r;
  return {
    kind: "eye",
    part: "pupil",
    polys: [],
    circles: [
      { cx: CENTER[0], cy: CENTER[1], r: radius, fill },
      {
        cx: CENTER[0] + (vEye.highlight.cx - vEye.pupil.cx) * scale,
        cy: CENTER[1] - (vEye.highlight.cy - vEye.pupil.cy) * scale,
        r: vEye.highlight.r * scale,
        fill: cut,
      },
    ],
  };
}

const ring = (r: number, part: string, fill?: ArtFill): ArtShape => ({
  kind: "eye",
  part,
  polys: [],
  circles: [{ cx: CENTER[0], cy: CENTER[1], r, fill, stroke: "line" }],
});

/**
 * Three facets round the orb, each pointing the way the orbit turns: right
 * over the top, down on the right, up on the left.
 */
function orbit(): ArtShape[] {
  const [x, y] = CENTER;
  const triangles: readonly (readonly [ArtPoint, ArtPoint, number, number])[] =
    [
      [[x - 4, y - 21.5], [x - 4, y - 10.5], edge.f, edge.a],
      [[x + 9, y + 3], [x + 20, y + 3], edge.d, edge.c],
      [[x - 20, y + 15], [x - 9, y + 15], edge.c, edge.d],
    ];
  return triangles.map(([a, b, fromA, fromB]) =>
    facet([a, b, meet(a, fromA, b, fromB)], { fill: "light", part: "orbit" }),
  );
}

export function shapes(state: AssistantState): ArtShape[] {
  switch (state) {
    case "idle":
      return [ring(17, "ring", "dark"), pupil(PUPIL)];
    case "listening":
      return [ring(22.5, "ring"), ring(17, "orb", "dark"), pupil(PUPIL)];
    case "thinking":
      return [ring(8.5, "orb", "dark"), pupil(3.8), ...orbit()];
    case "speaking":
      return [ring(17, "ring", "light"), pupil(9.4, ["dark", "light"])];
  }
}

export function AssistantFace({
  state,
  rendering = "drawn",
  className,
  label,
}: StateArtProps & { state: AssistantState; label?: string }) {
  return (
    <ArtFrame
      name={`assistant-${state}`}
      layer="mark"
      rendering={rendering}
      label={label}
      className={className ?? "size-24"}
    >
      <ArtShapes shapes={shapes(state)} rendering={rendering} decimals={2} />
    </ArtFrame>
  );
}
