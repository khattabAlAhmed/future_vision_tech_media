import type { MotionLevel } from "@/lib/motion/level";

// What the page's client parts ask the browser. desk.css and sections.css
// change to the phone's layout at the same width.

export const smallScreen = "(width < 60rem)";

/** Asks an element to move to its place. Nothing moves at `still`. */
export const glideAt = (level: MotionLevel): ScrollBehavior =>
  level === "full" ? "smooth" : "instant";

/**
 * Tells whether an element is on the screen of a tab in front, now and at
 * every change, so nothing runs where nobody looks. Returns how to stop.
 */
export function watchAwake(
  element: Element,
  onChange: (isAwake: boolean) => void,
): () => void {
  let isOnScreen = false;
  let was: boolean | null = null;
  const tell = () => {
    const is = isOnScreen && !document.hidden;
    if (is !== was) onChange(is);
    was = is;
  };
  const seen = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? false;
    tell();
  });
  seen.observe(element);
  document.addEventListener("visibilitychange", tell);
  return () => {
    seen.disconnect();
    document.removeEventListener("visibilitychange", tell);
  };
}
