import {
  aboveVPoints,
  svgPoints,
  vEye,
  vFacets,
  vViewBox,
  type Facet,
} from "@/components/hero/v3d/geometry";

import { withVars } from "./parts";

/** How far a wing moves when the logo opens, in the logo's own units. */
const wayOf = ({ side, inner }: Facet) =>
  inner ? [side * 0.083, 0.011] : [side * 0.195, 0.064];
/** The eye goes straight up. */
const eyeUp = -0.18;

const way = (x: number, y: number) =>
  withVars({ "--move-x": `${x}px`, "--move-y": `${y}px` });

/**
 * Our own logo in parts (AC-B8), from the one drawing that the header, the
 * icons and the hero use. A part only ever moves as a whole, so none of its
 * corners changes, and it is never turned round for Arabic.
 */
export function LogoParts({ title }: { title: string }) {
  const { ring, pupil, highlight } = vEye;
  return (
    <svg className="bi-logo" viewBox={vViewBox} role="img" aria-label={title}>
      <defs>
        <clipPath id="bi-above">
          <polygon points={aboveVPoints()} />
        </clipPath>
        <mask id="bi-light" maskContentUnits="userSpaceOnUse">
          <rect x="-1" y="-1" width="2" height="2" fill="white" />
          <circle
            cx={highlight.cx}
            cy={-highlight.cy}
            r={highlight.r}
            fill="black"
          />
        </mask>
      </defs>
      <g className="bi-eye" style={way(0, eyeUp)}>
        <circle
          className="bi-ring"
          cx={ring.cx}
          cy={-ring.cy}
          r={ring.r}
          strokeWidth={ring.width}
          clipPath="url(#bi-above)"
        />
        <circle
          className="bi-teal"
          cx={pupil.cx}
          cy={-pupil.cy}
          r={pupil.r}
          mask="url(#bi-light)"
        />
      </g>
      {vFacets.map((facet) => {
        const [x = 0, y = 0] = wayOf(facet);
        return (
          <polygon
            key={facet.name}
            className={`bi-wing bi-${facet.top}`}
            points={svgPoints(facet)}
            style={way(x, y)}
          />
        );
      })}
    </svg>
  );
}
