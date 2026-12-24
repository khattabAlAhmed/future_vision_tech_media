// Small, pure 3D maths for the landmark hero (spec 0022). Matrices are column
// major, the layout WebGL's uniformMatrix4fv takes, and typed as tuples so
// every entry is known to be there.

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
export type Mat4 = readonly [
  ...[number, number, number, number],
  ...[number, number, number, number],
  ...[number, number, number, number],
  ...[number, number, number, number],
];

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (from: number, to: number, t: number): number =>
  from + (to - from) * t;

/** Hermite smoothstep between two edges, 0 below and 1 above. */
export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/** Eases toward a target at the same speed whatever the frame rate. */
export const ease = (
  value: number,
  target: number,
  rate: number,
  dt: number,
): number => lerp(value, target, 1 - Math.exp(-rate * dt));

export const sub = (a: Vec3, b: Vec3): Vec3 => [
  a[0] - b[0],
  a[1] - b[1],
  a[2] - b[2],
];

export const dot = (a: Vec3, b: Vec3): number =>
  a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

export function normalize(a: Vec3): Vec3 {
  const length = Math.hypot(...a) || 1;
  return [a[0] / length, a[1] / length, a[2] / length];
}

/** `from` moved along `direction` by `distance`. */
export const along = (from: Vec3, direction: Vec3, distance: number): Vec3 => [
  from[0] + direction[0] * distance,
  from[1] + direction[1] * distance,
  from[2] + direction[2] * distance,
];

export const mixVec = (a: Vec3, b: Vec3, t: number): Vec3 => [
  lerp(a[0], b[0], t),
  lerp(a[1], b[1], t),
  lerp(a[2], b[2], t),
];

/** a × b: applies b first, then a. */
export function multiply(a: Mat4, b: Mat4): Mat4 {
  const [a0, a1, a2, a3, a4, a5, a6, a7] = a;
  const [, , , , , , , , a8, a9, a10, a11, a12, a13, a14, a15] = a;
  const column = (x: number, y: number, z: number, w: number) =>
    [
      a0 * x + a4 * y + a8 * z + a12 * w,
      a1 * x + a5 * y + a9 * z + a13 * w,
      a2 * x + a6 * y + a10 * z + a14 * w,
      a3 * x + a7 * y + a11 * z + a15 * w,
    ] as const;
  return [
    ...column(b[0], b[1], b[2], b[3]),
    ...column(b[4], b[5], b[6], b[7]),
    ...column(b[8], b[9], b[10], b[11]),
    ...column(b[12], b[13], b[14], b[15]),
  ];
}

export function lookAt(eye: Vec3, target: Vec3): Mat4 {
  const z = normalize(sub(eye, target));
  const x = normalize(cross([0, 1, 0], z));
  const y = cross(z, x);
  return [
    ...[x[0], y[0], z[0], 0],
    ...[x[1], y[1], z[1], 0],
    ...[x[2], y[2], z[2], 0],
    ...[-dot(x, eye), -dot(y, eye), -dot(z, eye), 1],
  ] as unknown as Mat4;
}

/** A perspective view whose middle sits at `shift` on the screen (-1 to 1). */
export function perspective(
  zoom: number,
  aspect: number,
  near: number,
  far: number,
  shift: Vec2,
): Mat4 {
  return [
    ...[zoom / aspect, 0, 0, 0],
    ...[0, zoom, 0, 0],
    ...[-shift[0], -shift[1], (far + near) / (near - far), -1],
    ...[0, 0, (2 * far * near) / (near - far), 0],
  ] as unknown as Mat4;
}

export const orthographic = (half: number, near: number, far: number): Mat4 =>
  [
    ...[1 / half, 0, 0, 0],
    ...[0, 1 / half, 0, 0],
    ...[0, 0, 2 / (near - far), 0],
    ...[0, 0, (far + near) / (near - far), 1],
  ] as unknown as Mat4;

/** Scales and moves the finished picture on the screen. */
export const onScreen = (scale: Vec2, move: Vec2): Mat4 =>
  [
    ...[scale[0], 0, 0, 0],
    ...[0, scale[1], 0, 0],
    ...[0, 0, 1, 0],
    ...[move[0], move[1], 0, 1],
  ] as unknown as Mat4;

export function inverse(m: Mat4): Mat4 {
  const [a, b, c, d, e, f, g, h] = m;
  const [, , , , , , , , i, j, k, l, n, o, p, q] = m;
  const b0 = a * f - b * e;
  const b1 = a * g - c * e;
  const b2 = a * h - d * e;
  const b3 = b * g - c * f;
  const b4 = b * h - d * f;
  const b5 = c * h - d * g;
  const b6 = i * o - j * n;
  const b7 = i * p - k * n;
  const b8 = i * q - l * n;
  const b9 = j * p - k * o;
  const b10 = j * q - l * o;
  const b11 = k * q - l * p;
  const s =
    1 / (b0 * b11 - b1 * b10 + b2 * b9 + b3 * b8 - b4 * b7 + b5 * b6 || 1);
  return [
    (f * b11 - g * b10 + h * b9) * s,
    (c * b10 - b * b11 - d * b9) * s,
    (o * b5 - p * b4 + q * b3) * s,
    (k * b4 - j * b5 - l * b3) * s,
    (g * b8 - e * b11 - h * b7) * s,
    (a * b11 - c * b8 + d * b7) * s,
    (p * b2 - n * b5 - q * b1) * s,
    (i * b5 - k * b2 + l * b1) * s,
    (e * b10 - f * b8 + h * b6) * s,
    (b * b8 - a * b10 - d * b6) * s,
    (n * b4 - o * b2 + q * b0) * s,
    (j * b2 - i * b4 - l * b0) * s,
    (f * b7 - e * b9 - g * b6) * s,
    (a * b9 - b * b7 + c * b6) * s,
    (o * b1 - n * b3 - p * b0) * s,
    (i * b3 - j * b1 + k * b0) * s,
  ];
}

/** A point through the matrix, with the perspective divide. */
export function transform(m: Mat4, [x, y, z]: Vec3): Vec3 {
  const w = m[3] * x + m[7] * y + m[11] * z + m[15] || 1;
  return [
    (m[0] * x + m[4] * y + m[8] * z + m[12]) / w,
    (m[1] * x + m[5] * y + m[9] * z + m[13]) / w,
    (m[2] * x + m[6] * y + m[10] * z + m[14]) / w,
  ];
}
