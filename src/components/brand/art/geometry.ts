// Drawing helpers for every piece of brand art (spec 0020.1, AC-K1; first
// written for the glyphs in spec 0019.2). Points are y down, and straight
// lines run only horizontal, vertical, or along one of the logo V's six
// outline edges. Shapes are built with these helpers so every point lands
// exactly on an allowed angle.

import { vCorners } from "@/components/hero/v3d/geometry";

export type GlyphPoint = readonly [number, number];

/** The V's outline, in order around its edge (y up, as in `vCorners`). */
const outline = [
  vCorners.leftTip,
  vCorners.leftBase,
  vCorners.point,
  vCorners.rightBase,
  vCorners.rightTip,
  vCorners.valley,
] as const;

/** A line's angle in degrees, measured y up and folded into [0, 180). */
function foldedAngle(dx: number, dyUp: number): number {
  const degrees = (Math.atan2(dyUp, dx) * 180) / Math.PI;
  return ((degrees % 180) + 180) % 180;
}

/** The six outline edge angles, in outline order (y up, degrees). */
export const vEdgeAngles: readonly number[] = outline.map((a, i) => {
  const b = outline[(i + 1) % outline.length] ?? a;
  return foldedAngle(b[0] - a[0], b[1] - a[1]);
});

/**
 * Every angle a glyph line may take, in degrees (y up, folded into
 * [0, 180)), sorted: horizontal, vertical and the V's six edges.
 */
export function glyphAngles(): number[] {
  return [0, 90, ...vEdgeAngles].sort((x, y) => x - y);
}

/** The V's edges by name, for drawing (degrees, y up). */
export const edge = {
  /** point to rightBase, the right wing's underside (about 35.7). */
  a: vEdgeAngles[2] ?? 0,
  /** rightTip to valley, the right wing's top (about 42.9). */
  b: vEdgeAngles[4] ?? 0,
  /** rightBase to rightTip, the right wing's end (about 63.3). */
  c: vEdgeAngles[3] ?? 0,
  /** leftTip to leftBase, the left wing's end (about 112.4). */
  d: vEdgeAngles[0] ?? 0,
  /** valley to leftTip, the left wing's top (about 140.5). */
  e: vEdgeAngles[5] ?? 0,
  /** leftBase to point, the left wing's underside (about 142.0). */
  f: vEdgeAngles[1] ?? 0,
} as const;

/** The unit step along an angle (degrees, y up), in grid units (y down). */
export function direction(angle: number): GlyphPoint {
  const radians = (angle * Math.PI) / 180;
  return [Math.cos(radians), -Math.sin(radians)];
}

/** The point `length` along `angle` from `from` (negative goes backward). */
export function go(
  from: GlyphPoint,
  angle: number,
  length: number,
): GlyphPoint {
  const [dx, dy] = direction(angle);
  return [from[0] + dx * length, from[1] + dy * length];
}

/** Where the line through `p` at `angleP` meets the line through `q` at `angleQ`. */
export function meet(
  p: GlyphPoint,
  angleP: number,
  q: GlyphPoint,
  angleQ: number,
): GlyphPoint {
  const [ux, uy] = direction(angleP);
  const [vx, vy] = direction(angleQ);
  const cross = ux * vy - uy * vx;
  if (Math.abs(cross) < 1e-9)
    throw new Error("Parallel glyph lines never meet");
  const t = ((q[0] - p[0]) * vy - (q[1] - p[1]) * vx) / cross;
  return [p[0] + ux * t, p[1] + uy * t];
}

/** The point on `line` (through `from` at `angle`) with this x. */
export function atX(from: GlyphPoint, angle: number, x: number): GlyphPoint {
  return meet(from, angle, [x, 0], 90);
}

/** The point on `line` (through `from` at `angle`) with this y. */
export function atY(from: GlyphPoint, angle: number, y: number): GlyphPoint {
  return meet(from, angle, [0, y], 0);
}

/** A segment's angle on the grid (y down in, degrees y up out, folded). */
export function segmentAngle(a: GlyphPoint, b: GlyphPoint): number {
  return foldedAngle(b[0] - a[0], a[1] - b[1]);
}

/**
 * A computed number as it is written into markup. Always round: Node and the
 * browser differ in the last digit of sines and cosines, and React reports
 * that as a hydration mismatch. Two decimals is far below a pixel; `+ 0`
 * drops -0.
 */
export function fixed(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor + 0;
}

/** Rounds a point for SVG output. */
export const round = ([x, y]: GlyphPoint): GlyphPoint => [fixed(x), fixed(y)];
