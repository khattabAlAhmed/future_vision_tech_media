import type { Direction } from "@/lib/i18n/editions";

// What the brass handle does (spec 0023.1, AC-W2), as pure rules: a drag, a
// tap, a swipe that turned into a scroll, and the keys.

/** How a hand left the handle. The browser takes a swipe to scroll the page. */
export type Release = "drag" | "tap" | "scroll";

/** `value` is the handle's place, 0 to 100, where the hand let go. */
export function isOpenAfter(
  release: Release,
  wasOpen: boolean,
  value: number,
): boolean {
  if (release === "drag") return value > 50;
  return release === "tap" ? !wasOpen : wasOpen;
}

/**
 * The state a key asks for, or null for a key that is not ours. Like any
 * range, the arrow toward the end of the line goes up. One press goes all the
 * way: the places between the two ends are only for the hand.
 */
export function isOpenAfterKey(
  key: string,
  isOpen: boolean,
  dir: Direction,
): boolean | null {
  switch (key) {
    case "ArrowUp":
    case "PageUp":
    case "End":
      return true;
    case "ArrowDown":
    case "PageDown":
    case "Home":
      return false;
    case "ArrowRight":
      return dir === "ltr";
    case "ArrowLeft":
      return dir === "rtl";
    case "Enter":
    case " ":
      return !isOpen;
    default:
      return null;
  }
}
