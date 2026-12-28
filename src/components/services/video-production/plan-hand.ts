import { planPictures } from "./pictures";

// A hand on the plan of the set (spec 0023.7, AC-V2): where it is round the
// glass, and whether it is on the rail. Pure.

const { center, rail } = planPictures.plan;

/** From a point of the plan, both from 0 to 1. 0 degrees is at the top. */
export function roundPlan(x: number, y: number): { deg: number; far: number } {
  const across = x - center[0];
  const down = y - center[1];
  return {
    deg: (Math.atan2(across, -down) * 180) / Math.PI,
    far: Math.hypot(across, down),
  };
}

export const isOnRail = (far: number): boolean =>
  far > rail * 0.55 && far < rail + 0.16;

/**
 * The same direction, counted from where the lamp is. So past the open end of
 * the rail the lamp waits at its stop and never jumps to the other side.
 */
export function unwind(deg: number, lamp: number): number {
  const turns = Math.round((lamp - deg) / 360);
  return deg + turns * 360;
}
