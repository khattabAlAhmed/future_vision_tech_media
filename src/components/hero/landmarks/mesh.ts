// The two shapes everything is drawn from (spec 0022): one box, and the V.

import { vCorners, vFacets, type Point } from "../v3d/geometry";
import { cross, normalize, sub, type Vec3 } from "./math";

/** Corners per face of the box. */
const face = 6;

/**
 * The box's faces in an order that lets a draw take only what can be seen:
 * the ground never shows its back to the viewer, and the sun, which is behind
 * the V, never sees its front. No box has an underside.
 */
export const boxParts = {
  all: { first: 0, count: 5 * face },
  /** Front, right, left, top. */
  toViewer: { first: 0, count: 4 * face },
  /** Left, top, back. */
  toSun: { first: 2 * face, count: 3 * face },
} as const;

const sides: readonly Vec3[] = [
  [0, 0, 1],
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, 0, -1],
];

/** A box from -1 to 1: a corner and a direction for each vertex. */
export function boxMesh(): Float32Array {
  return new Float32Array(
    sides.flatMap((normal) => {
      // Two directions along the face, so that it turns to the outside.
      const up: Vec3 = normal[1] ? [0, 0, -1] : [0, 1, 0];
      const right = cross(up, normal);
      const corner = (a: number, b: number) =>
        [0, 1, 2].map(
          (i) => (normal[i] ?? 0) + (right[i] ?? 0) * a + (up[i] ?? 0) * b,
        );
      const quad = [
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, -1],
        [1, 1],
        [-1, 1],
      ] as const;
      return quad.flatMap(([a, b]) => [...corner(a, b), ...normal]);
    }),
  );
}

/** How far each corner of the V comes toward the viewer. */
const depth: Record<keyof typeof vCorners, number> = {
  leftTip: 0.1575,
  leftBase: 0.1365,
  point: 0.315,
  valley: 0.1155,
  rightTip: 0.294,
  rightBase: 0.168,
};
const back = -0.17;
/** The thin gap that parts the four plates. */
const gap = 0.012;

/** Numbers per vertex of the V: place, direction, facet, and face or side. */
export const vStride = 8;

const depthOf = (point: Point): number => {
  const name = (Object.keys(vCorners) as (keyof typeof vCorners)[]).find(
    (key) => vCorners[key] === point,
  );
  return name ? depth[name] : 0;
};

/** The V as four thick plates, on the logo's own corners. Never mirrored. */
export function vMesh(): Float32Array {
  const out: number[] = [];
  vFacets.forEach((facet, index) => {
    const at = (i: 0 | 1 | 2): Vec3 => {
      const corner = facet.corners[i];
      return [corner[0], corner[1], depthOf(corner)];
    };
    const [a, b, c] = [at(0), at(1), at(2)];
    const middle = [
      (a[0] + b[0] + c[0]) / 3,
      (a[1] + b[1] + c[1]) / 3,
    ] as const;
    const inset = (p: Vec3): Vec3 => {
      const x = p[0] - middle[0];
      const y = p[1] - middle[1];
      const k = 1 - gap / Math.hypot(x, y);
      return [middle[0] + x * k, middle[1] + y * k, p[2]];
    };
    const front = [inset(a), inset(b), inset(c)] as const;
    const behind = front.map(([x, y]): Vec3 => [x, y, back]);
    const [ba = front[0], bb = front[1], bc = front[2]] = behind;
    const triangle = (p: Vec3, q: Vec3, r: Vec3, isFace: 0 | 1) => {
      const normal = normalize(cross(sub(q, p), sub(r, p)));
      for (const corner of [p, q, r])
        out.push(...corner, ...normal, index, isFace);
    };
    triangle(...front, 1);
    const edges = [
      [front[0], ba, bb, front[1]],
      [front[1], bb, bc, front[2]],
      [front[2], bc, ba, front[0]],
    ] as const;
    for (const [p, q, r, s] of edges) {
      triangle(p, q, r, 0);
      triangle(p, r, s, 0);
    }
    triangle(ba, bc, bb, 1);
  });
  return new Float32Array(out);
}
