// What the page's client parts ask the browser. The styles change to the
// phone's layout, and to one column, at the same widths.

export const phoneScreen = "(width < 47.5rem)";
export const oneColumn = "(width < 68.75rem)";

export const isPhone = (): boolean => matchMedia(phoneScreen).matches;

/**
 * Tells whether an element is on the screen of a tab in front, or a little
 * outside it, now and at every change, so nothing runs where nobody looks.
 * Returns how to stop.
 */
export function watchAwake(
  element: Element,
  onChange: (isAwake: boolean) => void,
): () => void {
  let isNear = false;
  let was: boolean | null = null;
  const tell = () => {
    const is = isNear && !document.hidden;
    if (is !== was) onChange(is);
    was = is;
  };
  const watch = new IntersectionObserver(
    (entries) => {
      isNear = entries.at(-1)?.isIntersecting ?? false;
      tell();
    },
    { rootMargin: "300px 0px" },
  );
  watch.observe(element);
  document.addEventListener("visibilitychange", tell);
  return () => {
    watch.disconnect();
    document.removeEventListener("visibilitychange", tell);
  };
}

/** Runs once, when the reader comes near. Returns what calls it off. */
export function whenNear(element: Element, run: () => void): () => void {
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
      watch.disconnect();
      run();
    },
    { rootMargin: "600px 0px" },
  );
  watch.observe(element);
  return () => watch.disconnect();
}

/** Runs once the page has loaded and is quiet. Returns what calls it off. */
export function whenQuiet(run: () => void): () => void {
  const canWait = "requestIdleCallback" in window;
  let idle = 0;
  const ask = () => {
    idle = canWait
      ? window.requestIdleCallback(run, { timeout: 1500 })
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

export const wait = (milliseconds: number): Promise<void> =>
  new Promise((done) => setTimeout(done, milliseconds));

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));
