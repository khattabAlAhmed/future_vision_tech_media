import { clamp, isPhone, wait } from "./screen";

// A lit window in the hand (spec 0023.8, AC-H6 and AC-H15). The mouse takes
// it as soon as it moves. A finger takes it after a short press, so the page
// can still be scrolled.

export interface Point {
  x: number;
  y: number;
}

export interface HandEvents {
  /** Whether there is a post to take on this day. */
  canTake: (day: number) => boolean;
  /** Takes the post out of its window, or refuses with null. */
  onLift: (day: number) => HTMLElement | null;
  /** Where the post goes when it is let go: a day, or back to its own. */
  onDrop: (from: number, over: number | null) => number;
  /** It is on its way to that window, and there after so long. */
  onLand: (from: number, to: number, after: number) => void;
  /** The middle of a window in the scene, in pixels. */
  spotOf: (day: number) => Point;
}

/** Pixels before the mouse drags, and before a finger only scrolls. */
const slack = { mouse: 6, touch: 9 } as const;
const press = 300;

export function watchHand(
  scene: HTMLElement,
  buttons: readonly HTMLElement[],
  events: HandEvents,
): () => void {
  let held: {
    id: number;
    day: number;
    start: Point;
    isTouch: boolean;
    timer?: ReturnType<typeof setTimeout>;
  } | null = null;
  let carried: { light: HTMLElement; at: Point; over: number | null } | null =
    null;
  /** The press that ends a drag is not a press on the window. */
  let wasDragged = false;
  let isTouch = false;
  const listening = new AbortController();
  const { signal } = listening;

  const mark = (day: number | null) => {
    if (!carried || carried.over === day) return;
    if (carried.over) delete buttons[carried.over - 1]?.dataset.over;
    const button = day ? buttons[day - 1] : undefined;
    if (button) button.dataset.over = "";
    carried.over = day;
  };

  function carry({ clientX, clientY }: PointerEvent): void {
    if (!carried) return;
    const { left, top } = scene.getBoundingClientRect();
    const at = { x: clientX - left, y: clientY - top };
    carried.at = at;
    carried.light.style.transform = `translate(${at.x}px, ${at.y}px)`;
    const house = buttons[0]?.parentElement?.offsetWidth ?? 0;
    let nearest = Math.max(house * (isPhone() ? 0.1 : 0.05), 60);
    let over: number | null = null;
    buttons.forEach((_, i) => {
      const spot = events.spotOf(i + 1);
      const far = Math.hypot(spot.x - at.x, spot.y - at.y);
      if (far >= nearest) return;
      nearest = far;
      over = i + 1;
    });
    mark(over);
  }

  function lift(event: PointerEvent): void {
    if (!held) return;
    wasDragged = true;
    const light = events.onLift(held.day);
    if (!light) {
      held = null;
      return;
    }
    scene.append(light);
    carried = { light, at: { x: 0, y: 0 }, over: null };
    document.documentElement.dataset.smCarrying = "";
    carry(event);
  }

  function drop(isLetGo: boolean): void {
    if (!held || !carried) return;
    const { day } = held;
    const { light, at, over } = carried;
    mark(null);
    carried = null;
    delete document.documentElement.dataset.smCarrying;
    const to = events.onDrop(day, isLetGo ? over : null);
    const spot = events.spotOf(to);
    const isFull = document.documentElement.dataset.motion === "full";
    const lasts = isFull
      ? clamp(Math.hypot(spot.x - at.x, spot.y - at.y) * 1.1, 60, 320)
      : 0;
    events.onLand(day, to, lasts * 0.8);
    light.animate(
      { transform: `translate(${spot.x}px, ${spot.y}px)` },
      { duration: lasts, easing: "cubic-bezier(.3,0,.2,1)", fill: "forwards" },
    );
    light.animate(
      { opacity: 0 },
      { delay: lasts, duration: isFull ? 200 : 0, fill: "forwards" },
    );
    void wait(lasts + 200).then(() => light.remove());
  }

  function letGo(isLetGo: boolean, id: number): void {
    if (held?.id !== id) return;
    clearTimeout(held.timer);
    drop(isLetGo);
    held = null;
    // The browser sends the click right after this.
    setTimeout(() => (wasDragged = false));
  }

  scene.addEventListener(
    "pointerdown",
    (event) => {
      wasDragged = false;
      const button = (event.target as Element).closest<HTMLElement>("button");
      const day = button ? buttons.indexOf(button) + 1 : 0;
      if (event.button || !day || !events.canTake(day)) return;
      isTouch = event.pointerType !== "mouse";
      held = {
        id: event.pointerId,
        day,
        start: { x: event.clientX, y: event.clientY },
        isTouch,
        timer: isTouch
          ? setTimeout(() => {
              navigator.vibrate?.(12);
              lift(event);
            }, press)
          : undefined,
      };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (held?.id !== event.pointerId) return;
      if (carried) return carry(event);
      const { start, timer } = held;
      const far = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (held.isTouch && far > slack.touch) {
        clearTimeout(timer);
        held = null;
      } else if (!held.isTouch && far > slack.mouse) lift(event);
    },
    { signal },
  );
  window.addEventListener("pointerup", (e) => letGo(true, e.pointerId), {
    signal,
  });
  window.addEventListener("pointercancel", (e) => letGo(false, e.pointerId), {
    signal,
  });
  // The page must not scroll under a post in the hand.
  window.addEventListener(
    "touchmove",
    (event) => {
      if (carried) event.preventDefault();
    },
    { passive: false, signal },
  );
  scene.addEventListener(
    "contextmenu",
    (event) => {
      if (isTouch && (event.target as Element).closest("button"))
        event.preventDefault();
    },
    { signal },
  );
  scene.addEventListener(
    "click",
    (event) => {
      if (!wasDragged) return;
      wasDragged = false;
      event.stopPropagation();
      event.preventDefault();
    },
    { capture: true, signal },
  );

  return () => {
    clearTimeout(held?.timer);
    mark(null);
    carried?.light.remove();
    delete document.documentElement.dataset.smCarrying;
    listening.abort();
  };
}
