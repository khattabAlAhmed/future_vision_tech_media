import { readLevel } from "@/components/motion/motion-store";

import { boxNames, type BoxName } from "./pictures";
import { messageBoxes } from "./plan";
import type { Point } from "./stage-hand";

// A slip of paper goes to its letter box (spec 0023.8, AC-H11). The real slip
// stays in its place as an empty frame, and a copy of it flies. The copy is
// cut off at the slot, so it seems to slide in.

export interface MailRoom {
  send: (message: number) => void;
  stop: () => void;
}
export interface MailEvents {
  /** The slip has left its place. */
  onSend: (message: number) => void;
  /** It is in its box, so its answer can be read. */
  onArrive: (message: number) => void;
}

interface Slot extends Point {
  width: number;
}
type Place = Pick<DOMRect, "left" | "top" | "width" | "height">;

const slack = 6;

export function openMail(
  root: HTMLElement,
  { onSend, onArrive }: MailEvents,
): MailRoom {
  const slips = [...root.querySelectorAll<HTMLElement>(".sm-slip")];
  const letter = (name: BoxName) =>
    root.querySelector<HTMLElement>(`.sm-letter[data-box="${name}"]`)!;
  const listening = new AbortController();
  const { signal } = listening;
  /** The last slip that was sent. Only its answer is told. */
  let last = 0;
  let wasDragged = false;
  let held: {
    message: number;
    slip: HTMLElement;
    start: Point;
    isMoving: boolean;
  } | null = null;

  function slotOf(name: BoxName): Slot {
    const flap = letter(name).querySelector(".sm-flap")!;
    const { left, top, width, height } = flap.getBoundingClientRect();
    const room = root.getBoundingClientRect();
    return {
      x: left + width / 2 - room.left,
      y: top + height * 0.62 - room.top,
      width,
    };
  }

  function swing(name: BoxName): void {
    const turns = [
      [0, 0],
      [52, 0.3],
      [46, 0.55],
      [-9, 0.82],
      [0, 1],
    ] as const;
    letter(name)
      .querySelector(".sm-flap i")
      ?.animate(
        turns.map(([degrees, offset]) => ({
          transform: `rotateX(${degrees}deg)`,
          offset,
        })),
        { duration: 620, easing: "ease-in-out" },
      );
  }

  /** `from` and `wrong`: where the hand let it go, and over which other box. */
  async function send(
    message: number,
    from?: Place,
    wrong?: BoxName,
  ): Promise<void> {
    const slip = slips[message];
    const box = messageBoxes[message];
    if (!slip || !box) return;
    const own = ++last;
    const arrive = () => {
      if (own === last && !signal.aborted) onArrive(message);
    };
    const level = readLevel();
    const { offsetWidth: width, offsetHeight: height } = slip;
    const start = from ?? slip.getBoundingClientRect();
    const room = root.getBoundingClientRect();
    const lean = from
      ? 0
      : parseFloat(getComputedStyle(slip).getPropertyValue("--sm-lean")) || 0;
    const mouth = document.createElement("div");
    mouth.className = "sm-mouth";
    const paper = slip.cloneNode(true) as HTMLElement;
    paper.dataset.flies = "";
    paper.tabIndex = -1;
    paper.style.width = `${width}px`;
    onSend(message);
    if (level === "still") return arrive();
    mouth.append(paper);
    mouth.setAttribute("aria-hidden", "true");
    root.append(mouth);

    const at = (x: number, y: number, size = 1, degrees = 0): Keyframe => ({
      transform: `translate(${(x - width / 2).toFixed(1)}px, ${(y - height / 2).toFixed(1)}px) rotate(${degrees}deg) scale(${size.toFixed(3)})`,
    });
    const fly = (frames: Keyframe[], duration: number, easing = "linear") =>
      paper.animate(frames, { duration, easing, fill: "forwards" }).finished;
    const sizeAt = (slot: Slot) => Math.min(1, (slot.width * 0.9) / width);
    /** Just over a slot, `gap` pixels from it. */
    const over = (slot: Slot, gap = 4) => {
      const size = sizeAt(slot);
      return at(slot.x, slot.y - (height * size) / 2 - gap, size);
    };
    const x = start.left + start.width / 2 - room.left;
    const y = start.top + start.height / 2 - room.top;

    if (level !== "full") {
      const there = at(x, y);
      await fly(
        [
          { ...there, opacity: 1 },
          { ...there, opacity: 0 },
        ],
        200,
      );
      mouth.remove();
      return arrive();
    }
    const travel = "cubic-bezier(.45,0,.25,1)";
    const goTo = async (slot: Slot, frames: Keyframe[], duration: number) => {
      mouth.dataset.open = "";
      await fly([...frames, over(slot)], duration, travel);
      delete mouth.dataset.open;
      mouth.style.height = `${slot.y}px`;
    };
    const leave = [at(x, y, 1, lean), { ...at(x, y - 14, 1.05), offset: 0.24 }];
    const goal = slotOf(box);
    if (wrong) {
      // The other box does not take it.
      const other = slotOf(wrong);
      const size = sizeAt(other);
      await goTo(other, leave, 360);
      await fly(
        [
          over(other),
          {
            ...at(other.x, other.y + height * size * 0.12, size),
            offset: 0.45,
          },
          over(other, 10),
        ],
        340,
      );
      await goTo(goal, [over(other, 10)], 280);
    } else await goTo(goal, leave, 360);
    swing(box);
    const size = sizeAt(goal);
    await fly(
      [over(goal), at(goal.x, goal.y + (height * size) / 2 + 4, size)],
      230,
      "cubic-bezier(.3,0,.8,.7)",
    );
    mouth.remove();
    arrive();
  }

  /* ------------------------------------------------ a slip in the hand */

  root.addEventListener(
    "pointerdown",
    ({ button, pointerType, target, clientX, clientY }) => {
      wasDragged = false;
      const slip = (target as Element).closest<HTMLElement>(".sm-slip");
      const message = slip ? slips.indexOf(slip) : -1;
      if (button || pointerType !== "mouse" || !slip || message < 0) return;
      if (slip.dataset.gone) return;
      held = {
        message,
        slip,
        start: { x: clientX, y: clientY },
        isMoving: false,
      };
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    ({ clientX, clientY }) => {
      if (!held) return;
      const { slip, start } = held;
      const [x, y] = [clientX - start.x, clientY - start.y];
      if (!held.isMoving && Math.hypot(x, y) < slack) return;
      held.isMoving = true;
      slip.dataset.held = "";
      slip.style.transform = `translate(${x}px, ${y}px) scale(1.04)`;
    },
    { signal },
  );
  function release({ type }: PointerEvent): void {
    if (!held) return;
    const { slip, message, isMoving } = held;
    held = null;
    if (!isMoving) return;
    wasDragged = true;
    setTimeout(() => (wasDragged = false));
    const place = slip.getBoundingClientRect();
    const was = slip.style.transform;
    delete slip.dataset.held;
    slip.style.transform = "";
    const x = place.left + place.width / 2;
    const y = place.top + place.height / 2;
    const over = boxNames.find((name) => {
      const { left, right, top, bottom } = letter(name).getBoundingClientRect();
      return x > left - 30 && x < right + 30 && y > top - 90 && y < bottom + 60;
    });
    if (type === "pointerup" && over) {
      const isRight = over === messageBoxes[message];
      void send(message, place, isRight ? undefined : over);
    } else if (readLevel() !== "still")
      slip.animate([{ transform: was }, {}], {
        duration: 260,
        easing: "ease-out",
      });
  }
  window.addEventListener("pointerup", release, { signal });
  window.addEventListener("pointercancel", release, { signal });
  root.addEventListener(
    "click",
    (event) => {
      if (!wasDragged) return;
      wasDragged = false;
      event.stopPropagation();
    },
    { capture: true, signal },
  );

  return {
    send: (message) => void send(message),
    stop() {
      listening.abort();
      for (const mouth of root.querySelectorAll(".sm-mouth")) mouth.remove();
    },
  };
}
