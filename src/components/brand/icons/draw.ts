import { vCorners, vEye, vFacets } from "@/components/hero/v3d/geometry";

// The small set of tools the icons are cut with. Every one returns SVG path
// data in absolute commands (M, L, H, V, C, Q, A, Z), so a test can read any
// icon back as points. Units are the 24 grid of the icons.

export type XY = readonly [number, number];

const n = (value: number): string => String(Number(value.toFixed(2)));
const pair = ([x, y]: XY): string => `${n(x)} ${n(y)}`;

/** A closed shape with straight sides. */
export const poly = (...points: readonly XY[]): string =>
  `M${points.map(pair).join("L")}Z`;

/** A block from its upper left to its lower right corner. */
export const block = (x1: number, y1: number, x2: number, y2: number): string =>
  `M${n(x1)} ${n(y1)}H${n(x2)}V${n(y2)}H${n(x1)}Z`;

export const disc = (cx: number, cy: number, r: number): string =>
  `M${n(cx - r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx + r)} ${n(cy)}A${n(r)} ${n(r)} 0 1 1 ${n(cx - r)} ${n(cy)}Z`;

/** The point at `degrees` (0 is the right, turning clockwise on screen). */
export const polar = ([cx, cy]: XY, r: number, degrees: number): XY => {
  const a = (degrees * Math.PI) / 180;
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
};

/** An end of a ring piece: its angle at the outer and at the inner edge. */
export type RingEnd = readonly [outer: number, inner: number];

/** A piece of a ring, running clockwise from one end to the other. */
export function band(
  center: XY,
  inner: number,
  outer: number,
  from: RingEnd,
  to: RingEnd,
): string {
  const at = (r: number, degrees: number) => pair(polar(center, r, degrees));
  const large = (a: number, b: number) => (b - a > 180 ? 1 : 0);
  const [r1, r2] = [n(outer), n(inner)];
  return `M${at(outer, from[0])}A${r1} ${r1} 0 ${large(from[0], to[0])} 1 ${at(outer, to[0])}L${at(inner, to[1])}A${r2} ${r2} 0 ${large(from[1], to[1])} 0 ${at(inner, from[1])}Z`;
}

/**
 * The end of a ring piece at `degrees`, moved clockwise by half of `gap`
 * (or back, when negative), so a cut between two pieces has straight sides.
 */
export const cut = (
  inner: number,
  outer: number,
  degrees: number,
  gap = 0,
): RingEnd => {
  const by = (r: number) => (Math.asin(gap / 2 / r) * 180) / Math.PI;
  return [degrees + by(outer), degrees + by(inner)];
};

/** A ring piece between two straight cuts, with `gap` clear at each end. */
export const ringPiece = (
  center: XY,
  inner: number,
  outer: number,
  from: number,
  to: number,
  gap: { from?: number; to?: number } = {},
): string =>
  band(
    center,
    inner,
    outer,
    cut(inner, outer, from, gap.from),
    cut(inner, outer, to, -(gap.to ?? 0)),
  );

/**
 * The end of a ring piece where it meets the line from `a` to `b`, `gap`
 * clear of it on the side of the ring's centre. A circle crosses the line
 * twice; this is the crossing further along, from `a` towards `b`.
 */
export function endAtLine(
  center: XY,
  inner: number,
  outer: number,
  a: XY,
  b: XY,
  gap: number,
): RingEnd {
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const [ux, uy] = [(b[0] - a[0]) / length, (b[1] - a[1]) / length];
  const side = (center[0] - a[0]) * -uy + (center[1] - a[1]) * ux;
  const off = side - Math.sign(side) * gap;
  const at = (r: number): number => {
    const along = Math.sqrt(r * r - off * off);
    const x = off * uy + along * ux;
    const y = -off * ux + along * uy;
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };
  return [at(outer), at(inner)];
}

/** Points drawn along an axis, then turned and set in their place. */
export const placed =
  (origin: XY, degrees: number, scale = 1) =>
  ([u, v]: XY): XY => {
    const a = (degrees * Math.PI) / 180;
    return [
      origin[0] + scale * (u * Math.cos(a) - v * Math.sin(a)),
      origin[1] + scale * (u * Math.sin(a) + v * Math.cos(a)),
    ];
  };

/** The logo's own V, never mirrored, by its centre and half width. */
export function logoV([cx, cy]: XY, half: number) {
  const top = vCorners.rightTip[1];
  const bottom = vCorners.point[1];
  const at = ([x, y]: XY): XY => [
    cx + x * half,
    cy + ((top + bottom) / 2 - y) * half,
  ];
  const facet = (name: (typeof vFacets)[number]["name"]): string =>
    poly(...(vFacets.find((f) => f.name === name)?.corners ?? []).map(at));
  return {
    /** The two lit facets. */
    lit: facet("leftOuter") + facet("rightInner"),
    /** The two facets turned away from the light. */
    turned: facet("leftInner") + facet("rightOuter"),
    facet,
    at,
  };
}

/** The eye's pupil with its round highlight cut out, as in the logo. */
export function pupil([cx, cy]: XY, r: number): string {
  const k = r / vEye.pupil.r;
  const hx = cx + (vEye.highlight.cx - vEye.pupil.cx) * k;
  const hy = cy - (vEye.highlight.cy - vEye.pupil.cy) * k;
  const hr = vEye.highlight.r * k;
  const dx = hx - cx;
  const dy = hy - cy;
  const d = Math.hypot(dx, dy);
  const along = (r * r - hr * hr + d * d) / (2 * d);
  const across = Math.sqrt(Math.max(r * r - along * along, 0));
  const [mx, my] = [cx + (dx * along) / d, cy + (dy * along) / d];
  const p1: XY = [mx - (across * dy) / d, my + (across * dx) / d];
  const p2: XY = [mx + (across * dy) / d, my - (across * dx) / d];
  return `M${pair(p1)}A${n(r)} ${n(r)} 0 1 1 ${pair(p2)}A${n(hr)} ${n(hr)} 0 0 0 ${pair(p1)}Z`;
}
