/** Runs one time, when the element comes into view. Returns what stops it. */
export function whenSeen(
  element: Element,
  options: IntersectionObserverInit,
  run: () => void,
): () => void {
  const watch = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    watch.disconnect();
    run();
  }, options);
  watch.observe(element);
  return () => watch.disconnect();
}
