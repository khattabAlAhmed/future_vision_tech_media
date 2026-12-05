// The V hero moment as pure functions of time, scroll and pointer (spec
// 0012): where each facet sits, how it fades, and the camera. The WebGL
// side (scene.ts) only feeds these numbers to the GPU.

import { vFacets, facetCentroid, type Facet } from "./geometry";
import {
  clamp,
  compose,
  multiply,
  perspective,
  rotationX,
  rotationY,
  rotationZ,
  scaling,
  smoothstep,
  transformPoint,
  translation,
  type Mat4,
  type Vec3,
} from "./math";

/**
 * The V's half width, as a share of the hero's shorter side. `VMark` sizes
 * the flat V with the same number (`min(72cqw, 72cqh)` is twice 0.36).
 */
export const markScale = 0.36;

/** Seconds: each facet's flight, and the gap between facet starts. */
export const assembly = { duration: 1.3, stagger: 0.09 } as const;

/** When the last facet lands (1.57 s for four facets). */
export const assemblyEnd =
  assembly.duration + assembly.stagger * (vFacets.length - 1);

/** The resting fold: each wing turns this far about the V's center line. */
const foldAngle = 0.22;
/** Most pointer tilt, in radians, about x and about y. */
export const maxTilt = { x: 0.16, y: 0.24 } as const;

const fovY = (30 * Math.PI) / 180;

/** Where each facet starts its flight: far back, off to its side, turned. */
const flights: readonly { offset: Vec3; rotation: Vec3 }[] = [
  { offset: [-2.6, 1.4, -9], rotation: [0.9, -1.3, 0.5] },
  { offset: [-1.2, -2.2, -7], rotation: [-1.1, 0.8, -0.7] },
  { offset: [1.4, 2.3, -8], rotation: [1.2, 0.9, 0.6] },
  { offset: [2.8, -1.2, -10], rotation: [-0.8, 1.4, -0.4] },
];

/** A facet's eased flight progress, 0 (start) to 1 (landed). */
export function flightProgress(
  elapsed: number,
  index: number,
  ease: (t: number) => number,
): number {
  const local = (elapsed - index * assembly.stagger) / assembly.duration;
  return ease(clamp(local, 0, 1));
}

/** How far the hero has scrolled out of the top of the viewport, 0 to 1. */
export function scrollProgress(top: number, height: number): number {
  if (height <= 0) return 0;
  return clamp(-top / height, 0, 1);
}

/**
 * The pointer as a -1 to 1 offset from the hero's center on each axis
 * (y up), clamped at the edges.
 */
export function pointerOffset(
  clientX: number,
  clientY: number,
  rect: { left: number; top: number; width: number; height: number },
): { x: number; y: number } {
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  return {
    x: clamp(((clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
    y: clamp(1 - ((clientY - rect.top) / rect.height) * 2, -1, 1),
  };
}

export interface Camera {
  viewProjection: Mat4;
  eye: Vec3;
}

/**
 * A perspective camera on the z axis, placed so the V's half width (1 unit)
 * covers `markScale` of the canvas's shorter side at z = 0.
 */
export function camera(width: number, height: number): Camera {
  const w = Math.max(1, width);
  const h = Math.max(1, height);
  const halfHeight = h / (2 * markScale * Math.min(w, h));
  const distance = halfHeight / Math.tan(fovY / 2);
  return {
    viewProjection: multiply(
      perspective(fovY, w / h, 0.1, distance + 20),
      translation(0, 0, -distance),
    ),
    eye: [0, 0, distance],
  };
}

export interface MomentInput {
  /** Seconds the moment has played (only while on screen). */
  elapsed: number;
  /** Scroll progress, 0 to 1. */
  open: number;
  /** Current tilt, -1 to 1 on each axis (already smoothed). */
  tilt: { x: number; y: number };
  ease: (t: number) => number;
}

export interface FacetPose {
  model: Mat4;
  /** 0 to 1: multiplies the facet's own opacity. */
  fade: number;
}

/** About a facet's own center, so a spin never swings it off course. */
const aboutCenter = (facet: Facet, matrix: Mat4): Mat4 => {
  const [cx, cy] = facetCentroid(facet);
  return compose(translation(cx, cy, 0), matrix, translation(-cx, -cy, 0));
};

/**
 * One facet's model matrix and fade. Applied in order: the resting fold,
 * the flight in from depth, the scroll opening, then the pointer tilt and
 * the opening scale on the whole V.
 */
export function facetPose(
  facet: Facet,
  index: number,
  input: MomentInput,
): FacetPose {
  const flight = flights[index % flights.length];
  const progress = flightProgress(input.elapsed, index, input.ease);
  const rest = 1 - progress;
  const open = clamp(input.open, 0, 1);

  const restPose = compose(
    rotationY(-facet.side * foldAngle),
    translation(0, 0, facet.inner ? 0.05 : 0),
  );

  const [ox, oy, oz] = flight?.offset ?? [0, 0, 0];
  const [rx, ry, rz] = flight?.rotation ?? [0, 0, 0];
  const flightPose = compose(
    translation(ox * rest, oy * rest, oz * rest),
    aboutCenter(
      facet,
      compose(rotationX(rx * rest), rotationY(ry * rest), rotationZ(rz * rest)),
    ),
  );

  const spread = facet.inner ? 1.1 : 1.6;
  const openPose = compose(
    translation(facet.side * spread * open, 0.25 * open, 1.6 * open),
    aboutCenter(facet, rotationY(facet.side * 0.7 * open)),
  );

  const group = compose(
    rotationX(-input.tilt.y * maxTilt.x),
    rotationY(input.tilt.x * maxTilt.y),
    scaling(1 + 0.45 * open),
  );

  return {
    model: compose(group, openPose, flightPose, restPose),
    fade: Math.min(1, progress * 1.8) * (1 - smoothstep(0.45, 0.95, open)),
  };
}

/** Facet indexes, farthest first, so the blending draws back to front. */
export function drawOrder(
  models: readonly Mat4[],
  facets: readonly Facet[] = vFacets,
): number[] {
  return facets
    .map((facet, index) => {
      const model = models[index];
      const [cx, cy] = facetCentroid(facet);
      return { index, z: model ? transformPoint(model, [cx, cy, 0])[2] : 0 };
    })
    .sort((a, b) => a.z - b.z)
    .map(({ index }) => index);
}

/** True once nothing moves on its own: every facet landed, the tilt still. */
export function isSettled(
  elapsed: number,
  tilt: { x: number; y: number },
  target: { x: number; y: number },
): boolean {
  return (
    elapsed >= assemblyEnd &&
    Math.abs(tilt.x - target.x) < 1e-3 &&
    Math.abs(tilt.y - target.y) < 1e-3
  );
}
