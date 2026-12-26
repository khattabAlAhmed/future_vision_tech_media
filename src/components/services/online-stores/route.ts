// The parcel on its rail (spec 0023.2, AC-S9). Where it is counts in steps:
// 0 is the first one. It follows the scrolling, or the step under the pointer.

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** How far the reader is along the steps, from 0 to the last one. */
export function goalFor({
  rail,
  isDown,
  view,
  steps,
}: {
  rail: { top: number; bottom: number; height: number };
  /** The steps go down the page, and not across it. */
  isDown: boolean;
  /** The height of the window. */
  view: number;
  steps: number;
}): number {
  const seen = view * 0.86 - (isDown ? rail.top : rail.bottom);
  const whole = isDown ? rail.height + view * 0.3 : view * 0.5;
  return clamp(seen / whole, 0, 1) * Math.max(steps - 1, 0);
}

/** The place between two stops, given where each of them is. */
export function placeAt(stops: readonly number[], at: number): number {
  const last = stops.length - 1;
  const first = clamp(Math.floor(at), 0, Math.max(last - 1, 0));
  const from = stops[first] ?? 0;
  const to = stops[first + 1] ?? from;
  return from + (to - from) * (at - first);
}

/** Starts the parcel and returns what stops it again. */
export function startRoute(route: HTMLElement, isFull: boolean): () => void {
  const rider = route.querySelector<HTMLElement>(".os-rider");
  const rail = route.querySelector<HTMLElement>(".os-rail");
  const items = [...route.querySelectorAll<HTMLElement>("li")];
  const [first, second] = items;
  if (!rider || !rail || !first) return () => {};
  let [at, goal, frame, rest] = [0, 0, 0, 0];
  let held: number | null = null;
  let isNear = false;

  const isDown = () =>
    second ? second.offsetTop > first.offsetTop : rail.offsetHeight > 200;

  const draw = () => {
    const down = isDown();
    const stops = items.map((item) =>
      down
        ? item.offsetTop - first.offsetTop
        : item.offsetLeft - first.offsetLeft,
    );
    const place = placeAt(stops, at);
    rider.style.transform = down
      ? `translateY(${place.toFixed(2)}px)`
      : `translateX(${place.toFixed(2)}px)`;
    const nearest = Math.round(at);
    for (const [i, item] of items.entries())
      item.toggleAttribute("data-on", i === nearest);
  };

  const step = () => {
    const left = goal - at;
    at = Math.abs(left) < 0.004 ? goal : at + left * 0.12;
    draw();
    frame = at === goal ? 0 : requestAnimationFrame(step);
  };

  const follow = () => {
    goal =
      held ??
      goalFor({
        rail: rail.getBoundingClientRect(),
        isDown: isDown(),
        view: innerHeight,
        steps: items.length,
      });
    if (!isFull) {
      at = Math.round(goal);
      return draw();
    }
    if (!frame && isNear && !document.hidden)
      frame = requestAnimationFrame(step);
  };

  // When the scrolling stops, the parcel comes to rest at the nearest stop.
  const onScroll = () => {
    clearTimeout(rest);
    if (!isNear) return;
    follow();
    rest = window.setTimeout(() => {
      if (held !== null) return;
      held = Math.round(goal);
      follow();
      held = null;
    }, 160);
  };

  const onPoint = ({ pointerType, target }: PointerEvent) => {
    if (pointerType !== "mouse" || !(target instanceof Element)) return;
    const over = items.findIndex((item) => item.contains(target));
    held = over < 0 ? null : over;
    follow();
  };
  const onLeave = () => {
    held = null;
    onScroll();
  };

  const halt = () => {
    cancelAnimationFrame(frame);
    clearTimeout(rest);
    frame = 0;
  };
  const onHide = () => (document.hidden ? halt() : onScroll());
  const near = new IntersectionObserver(([entry]) => {
    isNear = entry?.isIntersecting ?? false;
    if (isNear) onScroll();
    else halt();
  });
  const sized = new ResizeObserver(() => onScroll());

  near.observe(route);
  sized.observe(route);
  addEventListener("scroll", onScroll, { passive: true });
  document.addEventListener("visibilitychange", onHide);
  route.addEventListener("pointerover", onPoint);
  route.addEventListener("pointerleave", onLeave);
  return () => {
    halt();
    near.disconnect();
    sized.disconnect();
    removeEventListener("scroll", onScroll);
    document.removeEventListener("visibilitychange", onHide);
    route.removeEventListener("pointerover", onPoint);
    route.removeEventListener("pointerleave", onLeave);
    rider.style.transform = "";
    for (const item of items) item.removeAttribute("data-on");
  };
}
