import { edge } from "@/components/brand/art/geometry";

// The facet frame (spec 0020.2, AC-S7, AC-S8): a box with its top end and
// bottom start corners cut, as a CSS `clip-path` polygon. The cuts are
// computed for the box's ratio, so the cut edge holds the V's 35.7° angle
// at any ratio. `rest` has the same six points with no cut, so the frame
// can ease between the two.

export interface FacetClip {
  rest: string;
  cut: string;
}

const pct = (value: number) => `${Math.round(value * 1000) / 1000}%`;

/**
 * `cut` is the horizontal length of each cut as a share of the width.
 * Physical corners on purpose: the art never mirrors (spec 0020).
 */
export function facetClip(
  width: number,
  height: number,
  cut = 0.08,
  angle: number = edge.a,
): FacetClip {
  const across = cut * 100;
  const down =
    ((cut * width * Math.tan((angle * Math.PI) / 180)) / height) * 100;
  return {
    rest: `polygon(0 0, 100% 0, 100% 0, 100% 100%, 0 100%, 0 100%)`,
    cut: `polygon(0 0, ${pct(100 - across)} 0, 100% ${pct(down)}, 100% 100%, ${pct(across)} 100%, 0 ${pct(100 - down)})`,
  };
}

/** The angle a cut edge makes on a real box of this size, for the tests. */
export function cutAngle(width: number, height: number, clip: string): number {
  const match = /polygon\(0 0, ([\d.]+)% 0, 100% ([\d.]+)%/.exec(clip);
  if (!match) return Number.NaN;
  const across = ((100 - Number(match[1])) / 100) * width;
  const down = (Number(match[2]) / 100) * height;
  return (Math.atan2(down, across) * 180) / Math.PI;
}
