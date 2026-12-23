import { ArtFrame } from "@/components/brand/art/art-frame";
import { go } from "@/components/brand/art/geometry";
import type { ArtFill, ArtPoint, ArtShape } from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";
import { vEye, vFacets } from "@/components/hero/v3d/geometry";

import type { StateArtProps } from "./parts";

// The assistant's face (spec 0020.4, AC-Y5), for feature 23: an orb built
// from the logo's eye, its ring and its pupil with the cut highlight. Each
// state is its own drawing, so it still reads with no motion; at full each
// also moves (art.css). The orb keeps one size and place in all four, so the
// face never jumps between them. Decorative unless its caller names it.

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
/** How far out the thinking slivers ride, just clear of the orb. */
const ORBIT = 20.9;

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

type Wing = "leftOuter" | "rightOuter";

/**
 * A sliver of the V on the orbit: the logo's own long outer facet, light, on
 * the outside of its long edge, and its half turn, dark, on the inside.
 * `length` is that edge, set across the orbit's radius at `degrees`.
 */
function sliver(name: Wing, length: number, degrees: number): ArtShape[] {
  const corners = vFacets.find((f) => f.name === name)?.corners;
  if (!corners) return [];
  const [tip, , point] = corners;
  const middle = [(tip[0] + point[0]) / 2, (tip[1] + point[1]) / 2] as const;
  const scale = length / Math.hypot(tip[0] - point[0], tip[1] - point[1]);
  const [x, y] = go(CENTER, degrees, ORBIT);
  // The V hangs below its eye, so its facets face outwards there.
  const outwards = degrees > 180 ? scale : -scale;
  return (
    [
      [outwards, "light"],
      [-outwards, "dark"],
    ] as const
  ).map(([k, fill]) => ({
    kind: "facet",
    logo: true,
    part: "orbit",
    polys: [
      {
        points: corners.map(([cx, cy]): ArtPoint => [
          x + (cx - middle[0]) * k,
          y - (cy - middle[1]) * k,
        ]),
        closed: true,
        fill,
      },
    ],
  }));
}

/**
 * Three slivers round the orb, each lying along the orbit where one of the
 * V's long edges does so by itself. The fourth such place, top right, stays
 * open, so the still drawing already looks on its way round.
 */
const orbit = (): ArtShape[] => [
  ...sliver("rightOuter", 21, 143),
  ...sliver("leftOuter", 20, 216),
  ...sliver("rightOuter", 21, 323),
];

export function shapes(state: AssistantState): ArtShape[] {
  switch (state) {
    case "idle":
      return [ring(17, "ring", "dark"), pupil(PUPIL)];
    case "listening":
      return [ring(22.5, "ring"), ring(17, "orb", "dark"), pupil(PUPIL)];
    case "thinking":
      return [ring(17, "orb", "dark"), pupil(PUPIL), ...orbit()];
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
