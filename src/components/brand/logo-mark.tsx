import { useId } from "react";

import {
  aboveVPoints,
  svgPoints,
  vColorVariables,
  vEye,
  vFacets,
  vViewBox,
  type VColor,
} from "@/components/hero/v3d/geometry";
import { cn } from "@/lib/cn";

const color = (name: VColor) => `var(${vColorVariables[name]})`;

export type LogoPart = "all" | "facets" | "eye";

/**
 * The Future Vision logo as an inline SVG: the V's four facets and the eye
 * inside it, drawn from the one geometry the 3D hero also uses
 * (`v3d/geometry.ts`). Pure and server rendered; colors come from the brand
 * tokens in globals.css. Never mirrored in RTL.
 *
 * Decorative by default (`aria-hidden`); pass `title` when the mark is the
 * only thing naming its link. `part` draws only the facets or only the eye,
 * so the hero can hand the facets over to the 3D canvas and keep the eye.
 */
export function LogoMark({
  className,
  part = "all",
  title,
  svgId,
}: {
  className?: string;
  part?: LogoPart;
  title?: string;
  /** Names the drawing, so the shell's sprite can show it by reference. */
  svgId?: string;
}) {
  const id = useId();
  const clipId = `${id}-above-v`;
  const maskId = `${id}-highlight`;
  const { ring, pupil, highlight } = vEye;
  const showEye = part !== "facets";
  const showFacets = part !== "eye";

  return (
    <svg
      id={svgId}
      viewBox={vViewBox}
      data-logo-part={part}
      className={cn("block", className)}
      focusable="false"
      {...(title
        ? { role: "img", "aria-label": title }
        : { "aria-hidden": true })}
    >
      {showEye ? (
        <>
          <defs>
            <clipPath id={clipId}>
              <polygon points={aboveVPoints()} />
            </clipPath>
            <mask id={maskId} maskContentUnits="userSpaceOnUse">
              <rect x="-1" y="-1" width="2" height="2" fill="white" />
              <circle
                cx={highlight.cx}
                cy={-highlight.cy}
                r={highlight.r}
                fill="black"
              />
            </mask>
          </defs>
          <circle
            cx={ring.cx}
            cy={-ring.cy}
            r={ring.r}
            fill="none"
            strokeWidth={ring.width}
            clipPath={`url(#${clipId})`}
            style={{ stroke: color("turquoise") }}
          />
          <circle
            cx={pupil.cx}
            cy={-pupil.cy}
            r={pupil.r}
            mask={`url(#${maskId})`}
            style={{ fill: color("teal") }}
          />
        </>
      ) : null}
      {showFacets
        ? vFacets.map((facet) => (
            <polygon
              key={facet.name}
              points={svgPoints(facet)}
              style={{ fill: color(facet.top) }}
            />
          ))
        : null}
    </svg>
  );
}
