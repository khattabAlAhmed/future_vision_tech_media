import {
  svgPoints,
  vEye,
  vFacets,
  vViewBox,
} from "@/components/hero/v3d/geometry";
import { cn } from "@/lib/cn";

/**
 * A door's mark drawn from the logo's geometry, in `currentColor`: Built is
 * the V as a wireframe of its four facets, Seen is the eye (ring and pupil).
 * Stands in for every service glyph until the glyph set lands (spec 0019.2:
 * a service with no glyph shows its door mark). Never mirrored in RTL.
 */
export function DoorMark({
  side,
  className,
}: {
  side: "built" | "seen";
  className?: string;
}) {
  const { ring, pupil } = vEye;
  return (
    <svg
      viewBox={vViewBox}
      aria-hidden="true"
      focusable="false"
      className={cn("block size-5 shrink-0 overflow-visible", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="miter"
    >
      {side === "built" ? (
        vFacets.map((facet) => (
          <polygon
            key={facet.name}
            points={svgPoints(facet)}
            vectorEffect="non-scaling-stroke"
          />
        ))
      ) : (
        <>
          <circle
            cx={ring.cx}
            cy={-ring.cy}
            r={ring.r}
            vectorEffect="non-scaling-stroke"
          />
          <circle
            cx={pupil.cx}
            cy={-pupil.cy}
            r={pupil.r}
            fill="currentColor"
            stroke="none"
          />
        </>
      )}
    </svg>
  );
}
