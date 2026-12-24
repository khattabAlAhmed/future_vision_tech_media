// What is under the pointer (spec 0022, AC-4, AC-5): a place, the V, or the
// ground. Pure: a ray from the camera against boxes, no drawing.

import type { Camera } from "./camera";
import { along, normalize, sub, transform, type Vec3 } from "./math";
import type { Place } from "./pieces";
import { vPlace } from "./world";

export interface Pick {
  /** The place's index, or -1. */
  place: number;
  isV: boolean;
  /** Where the pointer's light falls on the ground. */
  ground: Vec3;
}

export const nothingPicked: Pick = { place: -1, isV: false, ground: [0, 0, 0] };

/** How far along the ray it enters the place's box, or null when it misses. */
function reach(place: Place, eye: Vec3, ray: Vec3): number | null {
  const { x, z, base, r, h } = place;
  const spans = [
    [x - r * 0.86, x + r * 0.86, eye[0], ray[0]],
    [base, base + h * 0.95, eye[1], ray[1]],
    [z - r * 0.7, z + r * 0.8, eye[2], ray[2]],
  ] as const;
  const [enter, leave] = spans.reduce<readonly [number, number]>(
    ([from, to], [low, high, start, step]) => {
      const a = (low - start) / (step || 1e-9);
      const b = (high - start) / (step || 1e-9);
      return [Math.max(from, Math.min(a, b)), Math.min(to, Math.max(a, b))];
    },
    [0, Infinity],
  );
  return enter < leave ? enter : null;
}

/** Whether a point of the V's own plane is on the V or its eye. */
function onV(x: number, y: number): boolean {
  if (y <= -0.8) return false;
  const onEye = Math.hypot(x + 0.13, y - 0.14) < 0.68;
  const onWings =
    y < 0.36 + Math.max(0, x) * 0.36 && y > -0.8125 + Math.abs(x + 0.15) * 0.75;
  return onEye || (onWings && Math.abs(x) < 1.05);
}

/** `x` and `y` are on the canvas, 0 to 1 from its top left. */
export function pick(
  camera: Camera,
  places: readonly Place[],
  x: number,
  y: number,
): Pick {
  const at = (depth: number) =>
    transform(camera.inverse, [x * 2 - 1, 1 - y * 2, depth]);
  const eye = at(-1);
  const ray = normalize(sub(at(1), eye));

  const nearest = places.reduce(
    (best, place, index) => {
      const distance = reach(place, eye, ray);
      return distance !== null && distance < best.distance
        ? { index, distance }
        : best;
    },
    { index: -1, distance: Infinity },
  );

  const toV = (vPlace.z - eye[2]) / ray[2];
  const spot = along(eye, ray, toV);
  const isV =
    toV > 0 &&
    toV < nearest.distance &&
    onV(
      (spot[0] - vPlace.x) / vPlace.scale,
      (spot[1] - vPlace.y) / vPlace.scale,
    );

  const place = places[nearest.index];
  if (place) {
    const hit = eye[0] + ray[0] * nearest.distance;
    return {
      place: isV ? -1 : nearest.index,
      isV,
      ground: [
        place.x + (hit - place.x) * 0.7,
        place.base,
        place.z + place.r * 0.6,
      ],
    };
  }
  const toGround = ray[1] < -0.02 ? -eye[1] / ray[1] : 40;
  return { place: -1, isV, ground: along(eye, ray, Math.min(toGround, 24)) };
}
