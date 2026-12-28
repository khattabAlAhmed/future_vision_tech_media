import { readLevel } from "@/components/motion/motion-store";

import { paneAt } from "./almonds";
import { largeWindow } from "./drawings";
import { glassNames, groups, type GlassName, type Group } from "./glass";
import type { WindowName } from "./pictures";

// A piece of glass in the visitor's hand (spec 0023.6, AC-B2): it follows with
// a little weight and slips into the pane it is dropped on. What moves is
// written straight to its element. A press on a piece does the same without
// any of this, so the hand is never the only way.

interface Spot {
  group: Group;
  x: number;
  y: number;
}

/** A mouse that moved this far is dragging, and not pressing. */
const dragFrom = 7;
/** A finger holds a piece this long before it comes along, in milliseconds. */
const holdFor = 230;
/** The piece stays over the finger, where it can be seen. */
const overFinger = 46;

/** The pane of the window under a point of the screen, and its middle. */
export function paneUnder(
  frame: Element,
  shape: WindowName,
  x: number,
  y: number,
  reach?: number,
): Spot | null {
  const drawn = frame.querySelector("svg")?.getBoundingClientRect();
  if (!drawn?.width) return null;
  const unit = drawn.width / largeWindow.width;
  const pane = paneAt(
    shape,
    (x - drawn.left) / unit + largeWindow.x,
    -(largeWindow.y + (y - drawn.top) / unit),
    reach,
  );
  return (
    pane && {
      group: pane.group,
      x: drawn.left + (pane.x - largeWindow.x) * unit,
      y: drawn.top + (-pane.y - largeWindow.y) * unit,
    }
  );
}

const middleOf = (element: Element) => {
  const { left, top, width, height } = element.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2, width };
};

const glassOf = (button: HTMLElement): GlassName | undefined =>
  glassNames.find((name) => name === button.dataset.glass);

interface Held {
  button: HTMLElement;
  piece: HTMLElement;
  glass: GlassName;
  isTouch: boolean;
  /** Where the press began, where the pointer is, and where the piece is. */
  start: readonly [number, number];
  x: number;
  y: number;
  atX: number;
  atY: number;
  size: number;
  copy: HTMLElement | null;
}

const transformOf = (x: number, y: number, turn: number, size: number) =>
  `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${turn.toFixed(1)}deg) scale(${size.toFixed(3)})`;

/** Lets the pieces of a tray be carried. Returns what ends it. */
export function startHand({
  tray,
  frame,
  shape,
  onLight,
  onDrop,
}: {
  tray: HTMLElement;
  frame: HTMLElement;
  shape: () => WindowName;
  onLight: (group: Group | null) => void;
  onDrop: (glass: GlassName, group: Group) => void;
}): () => void {
  let held: Held | null = null;
  let hold: ReturnType<typeof setTimeout> | undefined;
  let frameId = 0;
  /** The press that ends a drag is no press on the piece. */
  let wasCarried = false;
  const root = document.documentElement;

  const spotUnder = ({ x, y, isTouch }: Held): Spot | null => {
    const pane = paneUnder(
      frame,
      shape(),
      x,
      isTouch ? y - overFinger : y,
      0.3,
    );
    if (pane) return pane;
    // The name of a colour takes a piece too.
    const label = document
      .elementFromPoint(x, y)
      ?.closest<HTMLElement>("[data-group]");
    const group = groups.find((name) => name === label?.dataset.group);
    const piece = label?.querySelector(".bi-piece");
    return group && piece ? { group, ...middleOf(piece) } : null;
  };

  const follow = () => {
    if (!held?.copy) {
      frameId = 0;
      return;
    }
    const isFull = readLevel() === "full";
    const pull = isFull ? 0.26 : 1;
    const dx = (held.x - held.atX) * pull;
    const goal = held.isTouch ? held.y - overFinger : held.y;
    held.atX += dx;
    held.atY += (goal - held.atY) * pull;
    held.size += (1 - held.size) * 0.25;
    const turn = isFull ? Math.min(26, Math.max(-26, dx * 1.1)) : 0;
    held.copy.style.transform = transformOf(
      held.atX,
      held.atY,
      turn,
      held.size,
    );
    frameId = requestAnimationFrame(follow);
  };

  const take = () => {
    if (!held || held.copy) return;
    wasCarried = true;
    const { piece, button } = held;
    const from = middleOf(piece);
    const copy = document.createElement("div");
    copy.className = "bi-held";
    // Out here the picture of the pieces is not known, so it comes along.
    const pieces = "--bi-pieces";
    copy.style.setProperty(
      pieces,
      getComputedStyle(piece).getPropertyValue(pieces),
    );
    copy.append(piece.cloneNode());
    document.body.append(copy);
    button.toggleAttribute("data-away", true);
    Object.assign(held, {
      copy,
      atX: from.x,
      atY: from.y,
      size: from.width / copy.offsetWidth,
    });
    root.style.cursor = "grabbing";
    frameId ||= requestAnimationFrame(follow);
  };

  /** Into the pane under it, or back to its place in the tray. */
  const release = (isCancelled: boolean) => {
    clearTimeout(hold);
    const last = held;
    held = null;
    if (!last?.copy) return;
    const { copy, button, piece, glass, atX, atY } = last;
    const spot = isCancelled ? null : spotUnder(last);
    const place = middleOf(piece);
    root.style.cursor = "";
    onLight(null);
    const end = () => {
      copy.remove();
      button.removeAttribute("data-away");
    };
    if (readLevel() === "still") end();
    else {
      const goal = spot ?? place;
      const size = spot ? 0.3 : place.width / copy.offsetWidth;
      copy
        .animate(
          [
            { transform: transformOf(atX, atY, 0, 1), opacity: 1 },
            {
              transform: transformOf(goal.x, goal.y, 0, size),
              opacity: spot ? 0.2 : 1,
            },
          ],
          {
            duration: spot ? 210 : 320,
            easing: spot
              ? "cubic-bezier(0.5, 0, 0.8, 0.5)"
              : "cubic-bezier(0.3, 1.2, 0.5, 1)",
            fill: "forwards",
          },
        )
        .finished.then(end, end);
    }
    if (spot) onDrop(glass, spot.group);
  };

  const onDown = (event: PointerEvent) => {
    wasCarried = false;
    if (event.button !== 0 || !(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLElement>("button");
    const piece = button?.querySelector<HTMLElement>(".bi-piece");
    const glass = button && glassOf(button);
    if (!button || !piece || !glass) return;
    const { clientX: x, clientY: y } = event;
    const isTouch = event.pointerType === "touch";
    held = {
      button,
      piece,
      glass,
      isTouch,
      start: [x, y],
      x,
      y,
      atX: x,
      atY: y,
      size: 1,
      copy: null,
    };
    if (isTouch) hold = setTimeout(take, holdFor);
  };
  const onMove = ({ clientX, clientY }: PointerEvent) => {
    if (!held) return;
    held.x = clientX;
    held.y = clientY;
    if (!held.copy) {
      const [x, y] = held.start;
      if (Math.hypot(clientX - x, clientY - y) <= dragFrom) return;
      if (held.isTouch) {
        // The finger moves before the time is up: it scrolls the page.
        clearTimeout(hold);
        held = null;
        return;
      }
      take();
    }
    onLight(spotUnder(held)?.group ?? null);
  };
  const onUp = () => release(false);
  const onCancel = () => release(true);
  const onKey = ({ key }: KeyboardEvent) => {
    if (key === "Escape") release(true);
  };
  const onClick = (event: MouseEvent) => {
    // A keyboard's press has no `detail`, and it never follows a drag.
    if (wasCarried && event.detail) event.stopPropagation();
    wasCarried = false;
  };
  // While a piece is in the hand, the page under the finger stays where it is.
  const onTouchMove = (event: TouchEvent) => {
    if (held?.copy) event.preventDefault();
  };
  const onMenu = (event: Event) => {
    if (held?.isTouch) event.preventDefault();
  };
  const onDragStart = (event: Event) => event.preventDefault();

  tray.addEventListener("pointerdown", onDown);
  tray.addEventListener("click", onClick);
  tray.addEventListener("contextmenu", onMenu);
  tray.addEventListener("dragstart", onDragStart);
  window.addEventListener("pointermove", onMove, { passive: true });
  window.addEventListener("pointerup", onUp);
  window.addEventListener("pointercancel", onCancel);
  window.addEventListener("keydown", onKey);
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  return () => {
    release(true);
    cancelAnimationFrame(frameId);
    for (const left of document.querySelectorAll(".bi-held")) left.remove();
    tray.removeEventListener("pointerdown", onDown);
    tray.removeEventListener("click", onClick);
    tray.removeEventListener("contextmenu", onMenu);
    tray.removeEventListener("dragstart", onDragStart);
    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", onUp);
    window.removeEventListener("pointercancel", onCancel);
    window.removeEventListener("keydown", onKey);
    window.removeEventListener("touchmove", onTouchMove);
  };
}
