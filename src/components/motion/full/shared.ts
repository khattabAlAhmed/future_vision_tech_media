import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

import { bezierPoints, motionTokens } from "@/lib/motion/tokens";

// What every full layer piece shares: GSAP with its plugins, the token
// easings, and the cleanup registry stopFull() empties.

gsap.registerPlugin(ScrollTrigger, CustomEase, SplitText);

export { gsap, ScrollTrigger, SplitText };

export type Cleanup = () => void;

export const ease = {
  out: CustomEase.create("fv-out", bezierPoints(motionTokens.ease.out)),
  inOut: CustomEase.create("fv-in-out", bezierPoints(motionTokens.ease.inOut)),
};

export const seconds = (ms: number) => ms / 1000;

export const cleanups = new Set<Cleanup>();

/**
 * Registers a cleanup so stopFull() can run it. Running it twice is a no-op,
 * so a piece's own effect cleanup after stopFull() is safe.
 */
export function track(cleanup: Cleanup): Cleanup {
  let done = false;
  const once = () => {
    if (done) return;
    done = true;
    cleanups.delete(once);
    cleanup();
  };
  cleanups.add(once);
  return once;
}

export const noop: Cleanup = () => {};

export const finePointer = "(hover: hover) and (pointer: fine)";

/** 1 in LTR, -1 in RTL: the inline end side, for x axis motion. */
export function inlineDirection(): 1 | -1 {
  return document.documentElement.dir === "rtl" ? -1 : 1;
}

/**
 * Painted already: its box meets the viewport. Such an element is never
 * hidden to be animated again (AC-8).
 */
export function isInViewport(element: Element): boolean {
  const box = element.getBoundingClientRect();
  return (
    box.bottom > 0 &&
    box.top < window.innerHeight &&
    box.right > 0 &&
    box.left < window.innerWidth
  );
}
