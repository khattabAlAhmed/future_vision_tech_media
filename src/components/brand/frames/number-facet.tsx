import { edge, meet } from "@/components/brand/art/geometry";

// The numbers art (spec 0020.2, AC-S6): one facet on a flat base, its
// sides at the V's 63.3° and 112.4° edges, sitting behind a shared
// number's lower inline start corner. The number stays plain text.

const WIDTH = 100;
const apex = meet([0, 0], edge.c, [WIDTH, 0], edge.d);
const HEIGHT = Math.round(-apex[1] * 10) / 10;
const APEX_X = Math.round(apex[0] * 10) / 10;

export const numberFacetPoints = `0,${HEIGHT} ${WIDTH},${HEIGHT} ${APEX_X},0`;

export function NumberFacet() {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      className="number-facet pointer-events-none absolute start-[-0.15em] bottom-[0.1em] -z-10 h-auto w-[0.7em]"
    >
      <polygon points={numberFacetPoints} />
    </svg>
  );
}
