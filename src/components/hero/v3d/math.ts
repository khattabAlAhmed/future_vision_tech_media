// Small, pure 3D math for the V hero (spec 0012). Matrices are column major
// Float32Arrays, the layout WebGL's uniformMatrix4fv takes. Nothing here
// touches the DOM or WebGL, so Vitest runs it in node.

import { bezierPoints } from "@/lib/motion/tokens";

export type Vec3 = readonly [number, number, number];
export type Mat4 = Float32Array;

const at = (m: Mat4, index: number): number => m[index] ?? 0;

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number): number =>
  from + (to - from) * t;

/** Hermite smoothstep between two edges, 0 below and 1 above. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Frame rate independent easing toward a target: after `dt` seconds the
 * gap shrinks by `exp(-rate * dt)`.
 */
export const damp = (
  current: number,
  target: number,
  rate: number,
  dt: number,
): number => target + (current - target) * Math.exp(-rate * dt);

/**
 * A CSS `cubic-bezier(x1, y1, x2, y2)` timing function: solves x for t with
 * Newton steps, then bisection when the slope is too flat.
 */
export function cubicBezier(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): (t: number) => number {
  const cx = 3 * x1;
  const bx = 3 * (x2 - x1) - cx;
  const ax = 1 - cx - bx;
  const cy = 3 * y1;
  const by = 3 * (y2 - y1) - cy;
  const ay = 1 - cy - by;
  const curveX = (u: number) => ((ax * u + bx) * u + cx) * u;
  const curveY = (u: number) => ((ay * u + by) * u + cy) * u;
  const slopeX = (u: number) => (3 * ax * u + 2 * bx) * u + cx;

  const solve = (x: number): number => {
    let u = x;
    for (let i = 0; i < 8; i += 1) {
      const error = curveX(u) - x;
      if (Math.abs(error) < 1e-6) return u;
      const slope = slopeX(u);
      if (Math.abs(slope) < 1e-6) break;
      u -= error / slope;
    }
    let low = 0;
    let high = 1;
    u = x;
    for (let i = 0; i < 32; i += 1) {
      const value = curveX(u);
      if (Math.abs(value - x) < 1e-6) return u;
      if (value < x) low = u;
      else high = u;
      u = (low + high) / 2;
    }
    return u;
  };

  return (t) => {
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return curveY(solve(t));
  };
}

/** The easing function for a `cubic-bezier(...)` string, such as a motion token. */
export function easingFrom(css: string): (t: number) => number {
  const points = bezierPoints(css).split(",").map(Number);
  const [x1, y1, x2, y2] = points;
  if (
    points.length !== 4 ||
    x1 === undefined ||
    y1 === undefined ||
    x2 === undefined ||
    y2 === undefined ||
    points.some((point) => !Number.isFinite(point))
  ) {
    throw new Error(`Not a cubic-bezier easing: ${css}`);
  }
  return cubicBezier(x1, y1, x2, y2);
}

export function identity(): Mat4 {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

/** a × b: applies b first, then a. */
export function multiply(a: Mat4, b: Mat4): Mat4 {
  const out = new Float32Array(16);
  for (let column = 0; column < 4; column += 1) {
    for (let row = 0; row < 4; row += 1) {
      let sum = 0;
      for (let k = 0; k < 4; k += 1) {
        sum += at(a, k * 4 + row) * at(b, column * 4 + k);
      }
      out[column * 4 + row] = sum;
    }
  }
  return out;
}

/** Multiplies left to right, so the last matrix applies first. */
export const compose = (...matrices: Mat4[]): Mat4 =>
  matrices.reduce((product, next) => multiply(product, next), identity());

export function translation(x: number, y: number, z: number): Mat4 {
  const m = identity();
  m[12] = x;
  m[13] = y;
  m[14] = z;
  return m;
}

export function scaling(s: number): Mat4 {
  const m = identity();
  m[0] = s;
  m[5] = s;
  m[10] = s;
  return m;
}

export function rotationX(angle: number): Mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[5] = c;
  m[6] = s;
  m[9] = -s;
  m[10] = c;
  return m;
}

export function rotationY(angle: number): Mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[0] = c;
  m[2] = -s;
  m[8] = s;
  m[10] = c;
  return m;
}

export function rotationZ(angle: number): Mat4 {
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const m = identity();
  m[0] = c;
  m[1] = s;
  m[4] = -s;
  m[5] = c;
  return m;
}

/** A right handed perspective projection (the camera looks down -z). */
export function perspective(
  fovY: number,
  aspect: number,
  near: number,
  far: number,
): Mat4 {
  const f = 1 / Math.tan(fovY / 2);
  const m = new Float32Array(16);
  m[0] = f / aspect;
  m[5] = f;
  m[10] = (far + near) / (near - far);
  m[11] = -1;
  m[14] = (2 * far * near) / (near - far);
  return m;
}

/** A point through the matrix, with the perspective divide. */
export function transformPoint(m: Mat4, [x, y, z]: Vec3): Vec3 {
  const w = at(m, 3) * x + at(m, 7) * y + at(m, 11) * z + at(m, 15);
  const divide = w === 0 ? 1 : w;
  return [
    (at(m, 0) * x + at(m, 4) * y + at(m, 8) * z + at(m, 12)) / divide,
    (at(m, 1) * x + at(m, 5) * y + at(m, 9) * z + at(m, 13)) / divide,
    (at(m, 2) * x + at(m, 6) * y + at(m, 10) * z + at(m, 14)) / divide,
  ];
}

/** A direction through the matrix (no translation), normalized. */
export function transformDirection(m: Mat4, [x, y, z]: Vec3): Vec3 {
  const out: Vec3 = [
    at(m, 0) * x + at(m, 4) * y + at(m, 8) * z,
    at(m, 1) * x + at(m, 5) * y + at(m, 9) * z,
    at(m, 2) * x + at(m, 6) * y + at(m, 10) * z,
  ];
  const length = Math.hypot(...out) || 1;
  return [out[0] / length, out[1] / length, out[2] / length];
}
