/**
 * Runs `task` on idle after the window load event (spec 0005, AC-7): at
 * once inside `requestIdleCallback` when the page has already loaded, and
 * after `fallbackMs` where `requestIdleCallback` is missing. Returns a
 * cancel. Browser only.
 */
export function whenIdleAfterLoad(
  task: () => void,
  fallbackMs = 2000,
): () => void {
  let idle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if ("requestIdleCallback" in window) idle = requestIdleCallback(task);
    else timer = setTimeout(task, fallbackMs);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idle !== undefined) cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}
