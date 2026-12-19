import { edge } from "@/components/brand/art/geometry";
import type { Side } from "@/lib/nav/nav";

// A work card's corner facet (spec 0020.2, AC-S8): a small triangle in the
// door's accent (amber for Built, coral for Seen) on one of the two corners
// the facet frame never cuts. Built takes the top left, Seen the bottom
// right, by physical corner: the art never mirrors (spec 0020).

const WIDTH = 100;
const HEIGHT = Math.round(WIDTH * Math.tan((edge.a * Math.PI) / 180) * 10) / 10;

const points: Record<Side, string> = {
  built: `0,0 ${WIDTH},0 0,${HEIGHT}`,
  seen: `${WIDTH},${HEIGHT} 0,${HEIGHT} ${WIDTH},0`,
};

export function CornerFacets({ sides }: { sides: readonly Side[] }) {
  return sides.map((side) => (
    <svg
      key={side}
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className={`corner-facet corner-facet-${side}`}
    >
      <polygon points={points[side]} />
    </svg>
  ));
}
