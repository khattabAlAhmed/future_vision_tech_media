import type { CSSProperties, ReactNode } from "react";

import type { ArtArc, ArtCircle, ArtPoint, ArtPoly, ArtShape } from "./kit";

// Renders a piece's `shapes()` list as SVG (spec 0020, AC-1): a piece's
// component only passes its list here, so what the tests walk is exactly
// what the page draws. Colours are classes (`t-*` fills, `s-*` strokes)
// that art.css maps per rendering, so the markup stays small and themes
// with CSS. Server only: no client code.

export type Rendering = "drawn" | "lit";

const fixed = (value: number, decimals: number): string => {
  const factor = 10 ** decimals;
  return String(Math.round(value * factor) / factor + 0);
};

const pointsText = (points: readonly ArtPoint[], decimals: number) =>
  points
    .map(([x, y]) => `${fixed(x, decimals)},${fixed(y, decimals)}`)
    .join(" ");

function arcPath(arc: ArtArc, decimals: number): string {
  const at = (degrees: number) => {
    const t = (degrees * Math.PI) / 180;
    return [arc.cx + arc.r * Math.cos(t), arc.cy - arc.r * Math.sin(t)];
  };
  const [x1 = 0, y1 = 0] = at(arc.from);
  const [x2 = 0, y2 = 0] = at(arc.to);
  const large = Math.abs(arc.to - arc.from) > 180 ? 1 : 0;
  const r = fixed(arc.r, decimals);
  return `M${fixed(x1, decimals)} ${fixed(y1, decimals)}A${r} ${r} 0 ${large} 0 ${fixed(x2, decimals)} ${fixed(y2, decimals)}`;
}

function polyFills(poly: ArtPoly, decimals: number, key: string): ReactNode {
  return poly.fill ? (
    <polygon
      key={key}
      className={`art-fill t-${poly.fill}`}
      points={pointsText(poly.points, decimals)}
    />
  ) : null;
}

function polyStroke(poly: ArtPoly, decimals: number, key: string): ReactNode {
  if (!poly.stroke) return null;
  const Tag = poly.closed ? "polygon" : "polyline";
  return (
    <Tag
      key={key}
      className={`art-draw s-${poly.stroke}`}
      points={pointsText(poly.points, decimals)}
      pathLength={1}
    />
  );
}

function circle(c: ArtCircle, decimals: number, key: string): ReactNode[] {
  const geometry = {
    cx: fixed(c.cx, decimals),
    cy: fixed(c.cy, decimals),
    r: fixed(c.r, decimals),
  };
  return [
    c.fill ? (
      <circle
        key={`${key}f`}
        className={`art-fill t-${c.fill}`}
        {...geometry}
      />
    ) : null,
    c.stroke ? (
      <circle
        key={`${key}s`}
        className={`art-draw s-${c.stroke}`}
        pathLength={1}
        {...geometry}
      />
    ) : null,
  ];
}

function shapeNodes(shape: ArtShape, decimals: number): ReactNode[] {
  return [
    ...shape.polys.map((poly, i) => polyFills(poly, decimals, `f${i}`)),
    ...shape.polys.map((poly, i) => polyStroke(poly, decimals, `s${i}`)),
    ...(shape.circles ?? []).flatMap((c, i) => circle(c, decimals, `c${i}`)),
    ...(shape.arcs ?? []).map((arc, i) => (
      <path
        key={`a${i}`}
        className={`art-draw s-${arc.stroke}`}
        d={arcPath(arc, decimals)}
        pathLength={1}
      />
    )),
  ];
}

/**
 * Every shape as a `<g>` with its kind, its part name and its entrance
 * order. In `lit`, the filled panes are drawn twice more first, a little
 * larger and faint, as the glow (spec 0020, AC-2: no blur, no gradient).
 */
export function ArtShapes({
  shapes,
  rendering,
  decimals = 1,
}: {
  shapes: readonly ArtShape[];
  rendering: Rendering;
  decimals?: number;
}) {
  const glow =
    rendering === "lit"
      ? (["art-glow-1", "art-glow-2"] as const).map((name) => (
          <g key={name} className={`art-glow ${name}`} aria-hidden="true">
            {shapes.flatMap((shape, s) =>
              shape.polys.map((poly, i) =>
                polyFills(poly, decimals, `${s}-${i}`),
              ),
            )}
          </g>
        ))
      : null;
  return (
    <>
      {glow}
      {shapes.map((shape, index) => (
        <g
          key={index}
          className={`art-${shape.kind}`}
          data-part={shape.part}
          style={
            shape.order === undefined
              ? undefined
              : ({ "--i": shape.order } as CSSProperties)
          }
        >
          {shapeNodes(shape, decimals)}
        </g>
      ))}
    </>
  );
}
