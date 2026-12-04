import { startLenis } from "./lenis";
import { cleanups, ScrollTrigger, track } from "./shared";

// The full layer (spec 0005, AC-7): the only place that imports GSAP or
// Lenis. MotionRuntime loads it with import() on idle after load, at the full
// level only. Every function returns a cleanup that restores the server DOM;
// stopFull() runs all of them at once when the level leaves full (AC-4).

export type { Cleanup } from "./shared";
export { islandHeader } from "./header";
export {
  animateReveal,
  animateSplit,
  magnetic,
  mediaCursor,
  pinSection,
  type RevealOptions,
} from "./pieces";

export function startFull(): void {
  track(startLenis());
}

/** Tears everything down, leaving the page as the server rendered it. */
export function stopFull(): void {
  for (const cleanup of [...cleanups]) cleanup();
  ScrollTrigger.killAll();
}
