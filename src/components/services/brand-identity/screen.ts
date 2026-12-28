// What the page's client parts ask the browser. The styles change to the
// phone's layout at the same width.

export const phoneScreen = "(width < 47.5rem)";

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
  const seen = new IntersectionObserver((entries) => {
    isOnScreen = entries.at(-1)?.isIntersecting ?? false;
    tell();
  });
  seen.observe(element);
  document.addEventListener("visibilitychange", tell);
  return () => {
    seen.disconnect();
    document.removeEventListener("visibilitychange", tell);
  };
}
