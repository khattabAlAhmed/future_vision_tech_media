// What the page's client parts ask the browser. stage.css and sections.css
// change to the phone's layout at the same width.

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

/** Runs once the page has loaded and is quiet. Returns what calls it off. */
export function whenQuiet(run: () => void): () => void {
  const canWait = "requestIdleCallback" in window;
  let idle = 0;
  const ask = () => {
    idle = canWait
      ? window.requestIdleCallback(run, { timeout: 2500 })
      : window.setTimeout(run, 300);
  };
  if (document.readyState === "complete") ask();
  else window.addEventListener("load", ask, { once: true });
  return () => {
    window.removeEventListener("load", ask);
    if (canWait) window.cancelIdleCallback(idle);
    else clearTimeout(idle);
  };
}

/**
 * Follows the reader down a list: tells which item lies at a height of the
 * window, a share of it, while the list is near. Returns how to stop.
 */
export function followReader(
  list: Element,
  items: readonly Element[],
  height: () => number,
  onItem: (item: number) => void,
): () => void {
  let isNear = false;
  const look = () => {
    if (!isNear || items.length === 0) return;
    const line = height();
    const at = items.findIndex(
      (item) => item.getBoundingClientRect().bottom > line,
    );
    onItem(at < 0 ? items.length - 1 : at);
  };
  const watch = new IntersectionObserver(
    (entries) => {
      isNear = entries.at(-1)?.isIntersecting ?? false;
      look();
    },
    { rootMargin: "200px 0px" },
  );
  watch.observe(list);
  window.addEventListener("scroll", look, { passive: true });
  window.addEventListener("resize", look);
  return () => {
    watch.disconnect();
    window.removeEventListener("scroll", look);
    window.removeEventListener("resize", look);
  };
}

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Slow at both ends. */
export const ease = (share: number): number => share * share * (3 - 2 * share);
