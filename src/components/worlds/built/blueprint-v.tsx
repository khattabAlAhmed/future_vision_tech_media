import {
  svgPoints,
  vCorners,
  vEye,
  vFacets,
  vSize,
} from "@/components/hero/v3d/geometry";
import { cn } from "@/lib/cn";

// The six corners lettered A to F in `vCorners` key order (spec 0019.1, AC-D1).
const lettered = Object.entries(vCorners).map(([name, point], index) => ({
  name,
  letter: String.fromCharCode(65 + index),
  point,
}));

/** "+0.359": a sign and three decimals, Latin digits. */
export const coordinate = (value: number): string =>
  `${value < 0 ? "-" : "+"}${Math.abs(value).toFixed(3)}`;

const half = vSize.height / 2;
// Room around the logo for the labels and dimension lines.
const pad = { x: 0.62, top: 0.34, bottom: 0.5 };
const viewBox = `${-1 - pad.x} ${-half - pad.top} ${vSize.width + pad.x * 2} ${vSize.height + pad.top + pad.bottom}`;
const smallViewBox = `-1.08 ${-half - 0.08} 2.16 ${vSize.height + 0.16}`;

// Labels sit outside the V: away from the center, by the corner's side.
function labelOffset([x, y]: readonly [number, number]): {
  dx: number;
  dy: number;
  anchor: "start" | "end" | "middle";
} {
  if (y < -0.7) return { dx: 0, dy: 0.17, anchor: "middle" };
  if (Math.abs(x) < 0.2) return { dx: 0.06, dy: -0.06, anchor: "start" };
  return x < 0
    ? { dx: -0.07, dy: 0.05, anchor: "end" }
    : { dx: 0.07, dy: 0.05, anchor: "start" };
}

/**
 * The logo's V as an engineering drawing (spec 0019.1, AC-D1, AC-D2): the
 * four facets as outlines over faint faces, dashed construction lines, the
 * eye as circles, and, with `labels`, the corners A to F with their
 * coordinates and the width and height dimension lines. Server rendered,
 * decorative, never mirrored in RTL. With `draw`, the facets draw on at the
 * full motion level only (globals.css `.bp-facet`).
 */
export function BlueprintV({
  labels = true,
  draw = false,
  className,
}: {
  labels?: boolean;
  draw?: boolean;
  className?: string;
}) {
  const { ring, pupil } = vEye;
  const tips = [vCorners.leftTip, vCorners.rightTip] as const;
  const bottom = half + 0.24;
  const side = 1 + 0.28;
  const tick = 0.05;
  const label = "label-mono fill-(--drawing-label)";

  return (
    <svg
      viewBox={labels ? viewBox : smallViewBox}
      aria-hidden="true"
      focusable="false"
      direction="ltr"
      data-draw={draw ? "load" : undefined}
      className={cn("block h-auto w-full overflow-visible", className)}
      fill="none"
      stroke="var(--drawing-line)"
      strokeWidth="1"
      strokeLinejoin="miter"
    >
      {/* Construction lines. */}
      <g strokeDasharray="4 6" opacity="0.45">
        {tips.map(([, y]) => (
          <line
            key={y}
            x1={-1 - (labels ? 0.3 : 0.05)}
            x2={1 + (labels ? 0.3 : 0.05)}
            y1={-y}
            y2={-y}
            vectorEffect="non-scaling-stroke"
          />
        ))}
        <line
          x1={vCorners.point[0]}
          x2={vCorners.point[0]}
          y1={-half - 0.05}
          y2={half + 0.05}
          vectorEffect="non-scaling-stroke"
        />
      </g>

      {/* Faces, then the outlines that draw on. */}
      {vFacets.map((facet) => (
        <polygon
          key={`${facet.name}-face`}
          points={svgPoints(facet)}
          fill="var(--drawing-face)"
          fillOpacity={facet.inner ? 0.28 : 0.14}
          stroke="none"
        />
      ))}
      {vFacets.map((facet, index) => (
        <polygon
          key={facet.name}
          points={svgPoints(facet)}
          pathLength={1}
          className="bp-facet"
          style={{ "--i": index } as React.CSSProperties}
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      ))}

      {/* The eye. */}
      <circle
        cx={ring.cx}
        cy={-ring.cy}
        r={ring.r}
        strokeDasharray="2 4"
        vectorEffect="non-scaling-stroke"
      />
      <circle
        cx={pupil.cx}
        cy={-pupil.cy}
        r={pupil.r}
        vectorEffect="non-scaling-stroke"
      />

      {labels ? (
        <>
          {lettered.map(({ name, letter, point }) => {
            const [x, y] = point;
            const { dx, dy, anchor } = labelOffset(point);
            return (
              <g key={name}>
                <circle
                  cx={x}
                  cy={-y}
                  r={0.022}
                  fill="var(--drawing-line)"
                  stroke="none"
                />
                <text
                  x={x + dx}
                  y={-y + dy}
                  textAnchor={anchor}
                  fontSize="0.068"
                  stroke="none"
                  className={label}
                >
                  {`${letter} ${coordinate(x)}, ${coordinate(y)}`}
                </text>
              </g>
            );
          })}

          {/* Width 2.000 along the bottom, height 1.625 on the right. */}
          <g vectorEffect="non-scaling-stroke">
            <line
              x1={-1}
              x2={1}
              y1={bottom}
              y2={bottom}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={-1}
              x2={-1}
              y1={bottom - tick}
              y2={bottom + tick}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={1}
              x2={1}
              y1={bottom - tick}
              y2={bottom + tick}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={side}
              x2={side}
              y1={-half}
              y2={half}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={side - tick}
              x2={side + tick}
              y1={-half}
              y2={-half}
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={side - tick}
              x2={side + tick}
              y1={half}
              y2={half}
              vectorEffect="non-scaling-stroke"
            />
          </g>
          <text
            x={0}
            y={bottom + 0.13}
            textAnchor="middle"
            fontSize="0.075"
            stroke="none"
            className={label}
          >
            {vSize.width.toFixed(3)}
          </text>
          <text
            x={side + 0.08}
            y={0.025}
            textAnchor="start"
            fontSize="0.075"
            stroke="none"
            className={label}
          >
            {vSize.height.toFixed(3)}
          </text>
        </>
      ) : null}
    </svg>
  );
}
