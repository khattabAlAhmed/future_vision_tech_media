import { roles, type Role } from "./machine-state";

// The key in its lock (spec 0023.5, AC-C4), in degrees from straight up. The
// first role is where lines begin: on the right in Arabic. Pure.

/** From one mark on the lock to the next. */
const step = 50;
/** As far as the hand can turn it. */
const most = 64;

export const keyAngle = (role: Role, isRtl: boolean) =>
  (role - 1) * (isRtl ? -step : step);

/** The role whose mark is nearest. */
export const nearestRole = (angle: number, isRtl: boolean): Role =>
  roles.reduce((best, role) =>
    Math.abs(keyAngle(role, isRtl) - angle) <
    Math.abs(keyAngle(best, isRtl) - angle)
      ? role
      : best,
  );

/** The angle from the middle of the lock to a point. */
export function pointAngle(
  lock: { left: number; top: number; width: number; height: number },
  x: number,
  y: number,
): number {
  const across = x - lock.left - lock.width / 2;
  const up = lock.top + lock.height / 2 - y;
  const angle = (Math.atan2(across, up) * 180) / Math.PI;
  return Math.min(most, Math.max(-most, angle));
}
