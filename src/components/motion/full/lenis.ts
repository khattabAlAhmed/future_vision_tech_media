import Lenis from "lenis";

import { motionTokens } from "@/lib/motion/tokens";

import { finePointer, gsap, noop, ScrollTrigger, type Cleanup } from "./shared";

// Overlays that scroll on their own: Lenis leaves their wheel events alone.
const ownScroll = '[role="dialog"], [role="listbox"], [role="menu"]';

/**
 * Lenis smooth scroll, on fine pointers only (touch keeps native scroll).
 * One instance on the window, driven by the GSAP ticker so ScrollTrigger and
 * Lenis share one clock. Anchors and focus moves stay native; Lenis is synced
 * after them so it never snaps back (AC-9).
 */
export function startLenis(): Cleanup {
  if (!matchMedia(finePointer).matches) return noop;
  const lenis = new Lenis({
    lerp: motionTokens.lenis.lerp,
    anchors: false,
    autoRaf: false,
    // The level already honors reduced motion; Full is the visitor's choice.
    respectReducedMotion: false,
    prevent: (node) => node.matches(ownScroll),
  });
  lenis.on("scroll", ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);

  // After a native jump, take the new place as Lenis's own.
  let frame = 0;
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() =>
      lenis.scrollTo(window.scrollY, { immediate: true, force: true }),
    );
  };
  window.addEventListener("hashchange", sync);
  document.addEventListener("focusin", sync);

  // React Aria sets overflow: hidden on <html> while an overlay is open.
  const root = document.documentElement;
  const followOverflow = () => {
    if (root.style.overflow === "hidden") lenis.stop();
    else lenis.start();
  };
  const observer = new MutationObserver(followOverflow);
  observer.observe(root, { attributes: true, attributeFilter: ["style"] });
  followOverflow();

  return () => {
    observer.disconnect();
    window.removeEventListener("hashchange", sync);
    document.removeEventListener("focusin", sync);
    cancelAnimationFrame(frame);
    gsap.ticker.remove(tick);
    gsap.ticker.lagSmoothing(500, 33);
    lenis.destroy();
  };
}
