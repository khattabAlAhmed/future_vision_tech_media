import type { Side } from "@/lib/nav/nav";

import { V_SLOPE } from "./v-edge";

// A work card's folded corner (spec 0021.2, AC-I9), in the door's accent
// (amber for Built, coral for Seen) on one of the two corners the facet frame
// never cuts: the corner turned over along the V's 35.7 degree edge, its
// outside in shade and the flap in light. Built takes the top left, Seen the
// bottom right, by physical corner: the art never mirrors.

type Point = readonly [number, number];

const WIDTH = 100;
const DOWN = WIDTH * V_SLOPE;
/** Where the corner lands once it is folded over the line between its ends. */
const k = (2 * WIDTH * DOWN) / (WIDTH ** 2 + DOWN ** 2);
const flap: Point = [k * DOWN, k * WIDTH];
const HEIGHT = Math.ceil(flap[1]);

const shapes = {
  shade: [
    [0, 0],
    [WIDTH, 0],
    [0, DOWN],
  ],
  lit: [[WIDTH, 0], flap, [0, DOWN]],
} as const satisfies Record<string, readonly Point[]>;

/** The Seen corner is the same fold, turned half round. */
export const cornerPoints = (side: Side, face: keyof typeof shapes) =>
  shapes[face].map(([x, y]): Point => {
    const at: Point = side === "built" ? [x, y] : [WIDTH - x, HEIGHT - y];
    return [Math.round(at[0] * 10) / 10, Math.round(at[1] * 10) / 10];
  });

export function CornerFacets({ sides }: { sides: readonly Side[] }) {
  return sides.map((side) => (
    <svg
      key={side}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={`corner-facet corner-facet-${side}`}
    >
      {(["shade", "lit"] as const).map((face) => (
        <polygon
          key={face}
          className={`corner-facet-${face}`}
          points={cornerPoints(side, face)
            .map((point) => point.join(","))
            .join(" ")}
        />
      ))}
    </svg>
  ));
}
