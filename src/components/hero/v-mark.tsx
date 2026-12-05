import { useId } from "react";

import { cn } from "@/lib/cn";

import {
  rimEdge,
  svgPoints,
  vColorVariables,
  vFacets,
  vViewBox,
  type VColor,
} from "./v3d/geometry";

const color = (name: VColor) => `var(${vColorVariables[name]})`;

/**
 * The flat V (spec 0012): the logo's four facets drawn as an SVG on the
 * server, from the same geometry the 3D moment assembles. Decorative, and
 * never mirrored in RTL.
 */
export function VMark({ className }: { className?: string }) {
  const id = useId();
  return (
    <svg
      viewBox={vViewBox}
      aria-hidden="true"
      focusable="false"
      className={cn("block overflow-visible", className)}
    >
      <defs>
        {vFacets.map((facet) => (
          <linearGradient
            key={facet.name}
            id={`${id}-${facet.name}`}
            x1="0"
            y1="0"
            x2="0.35"
            y2="1"
          >
            <stop offset="0" style={{ stopColor: color(facet.top) }} />
            <stop offset="1" style={{ stopColor: color(facet.bottom) }} />
          </linearGradient>
        ))}
      </defs>
      {vFacets.map((facet) => (
        <polygon
          key={facet.name}
          points={svgPoints(facet)}
          fill={`url(#${id}-${facet.name})`}
          fillOpacity={facet.opacity}
        />
      ))}
      {vFacets.map((facet) => {
        const edge = rimEdge(facet);
        if (!edge) return null;
        const [[x1, y1], [x2, y2]] = edge;
        return (
          <line
            key={facet.name}
            x1={x1}
            y1={-y1}
            x2={x2}
            y2={-y2}
            strokeWidth="0.03"
            strokeLinecap="round"
            style={{ stroke: color("amber") }}
          />
        );
      })}
    </svg>
  );
}
