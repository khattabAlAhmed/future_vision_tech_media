import { readLevel } from "@/components/motion/motion-store";

import type { Spot } from "./lamp";
import type { Box } from "./lamp-view";
import { glideAt, smallScreen } from "./screen";
import { livePaper, type PaperName } from "./showroom";

// How a change at the desk is seen (spec 0023.4, AC-A2 to AC-A4). React has
// already drawn the result, and each of these shows how it got there: at
// `light` as a fade, at `still` not at all. `settle` lands them all.

export interface DeskMoves {
  settle: () => void;
  /** Copies the tape before a new one starts. The copy then runs out. */
  liftTape: () => () => void;
  print: () => void;
  reply: () => void;
  /** The newest slip falls into the tray, and the bell rings. */
  drop: () => void;
  /** On a phone, a paper comes up from its name to the top of the pile. */
  bring: (from: PaperName, to: PaperName) => void;
  /** Off the desk, from where a hand let it go. */
  leave: (paper: PaperName, box: Box | null, from?: Spot) => void;
  comeBack: (paper: PaperName, box: Box | null) => void;
  /** Back to its place, when it was not pulled far enough. */
  snapBack: (paper: PaperName, from: Spot) => void;
  /** On a phone the message, the paper and the reply come into one window. */
  scrollToDesk: () => void;
}

/** A paper that was thrown goes on in its own direction. */
const thrown = 60;
/** The site's header, and a little air. */
const headerRoom = 76;

const shift = ({ x, y }: Spot, more = "") => `translate(${x}px,${y}px)${more}`;

export function createMoves(stage: HTMLElement): DeskMoves {
  const running = new Set<Animation>();
  const small = matchMedia(smallScreen);
  const find = <T extends HTMLElement>(query: string) =>
    stage.querySelector<T>(query);
  const fileOf = (paper: PaperName) => find(`[data-paper="${paper}"]`);
  const sheetOf = (paper: PaperName) =>
    find(`[data-paper="${paper}"] .aa-sheet`);
  const isFull = () => readLevel() === "full";
  /** 1 where lines end on the right, and -1 where they end on the left. */
  const side = () => (getComputedStyle(stage).direction === "rtl" ? -1 : 1);

  const play = (
    element: Element | null,
    frames: Keyframe[],
    options: KeyframeAnimationOptions,
    then?: () => void,
  ) => {
    if (!element || readLevel() === "still") return;
    const animation = element.animate(frames, options);
    running.add(animation);
    animation.onfinish = () => {
      running.delete(animation);
      then?.();
    };
  };
  const fade = (element: Element | null, duration = 180, delay = 0) =>
    play(element, [{ opacity: 0 }, { opacity: 1 }], {
      duration,
      delay,
      fill: "backwards",
    });

  /** Over the other papers while it moves. */
  const hold = (paper: PaperName, isHeld: boolean) =>
    fileOf(paper)?.toggleAttribute("data-held", isHeld);

  /** The way off the desk, from a paper's own place. */
  const wayOut = (paper: PaperName, box: Box | null): Spot => {
    const { x, y, width, height } = box ?? { x: 0, y: 0, width: 0, height: 0 };
    const wide = stage.clientWidth;
    if (small.matches) return { x: -side() * (wide + 20), y: 30 };
    if (paper === livePaper) {
      const toEdge = Math.min(x, wide - x - width);
      return { x: side() * (width + toEdge + 60), y: 20 };
    }
    return { x: 0, y: -(y + height + 80) };
  };

  return {
    settle: () => {
      for (const animation of running) animation.cancel();
      running.clear();
      find(".aa-old-tape")?.replaceChildren();
      for (const file of stage.querySelectorAll("[data-held]"))
        file.removeAttribute("data-held");
    },

    liftTape: () => {
      const place = find(".aa-old-tape");
      const old = find(".aa-tape")?.cloneNode(true);
      if (!place || !(old instanceof HTMLElement)) return () => {};
      return () => {
        if (!isFull() || small.matches) return;
        place.replaceChildren(old);
        play(
          old,
          [
            { transform: "none" },
            { transform: `translateX(${-side() * 1700}px)` },
          ],
          {
            duration: 460,
            easing: "cubic-bezier(.4,0,.8,.6)",
            fill: "forwards",
          },
          () => old.remove(),
        );
      };
    },

    print: () => {
      const tape = find(".aa-tape");
      const cell = tape?.lastElementChild;
      if (!tape || !(cell instanceof HTMLElement)) return;
      if (small.matches || !isFull()) return fade(isFull() ? cell : tape);
      play(
        tape,
        [
          { transform: `translateX(${side() * cell.offsetWidth}px)` },
          { transform: "none" },
        ],
        { duration: 230, easing: "steps(9)" },
      );
      play(
        find(".aa-printer img"),
        [{ translate: "0 0" }, { translate: "0 1px" }, { translate: "0 0" }],
        { duration: 60, iterations: 4 },
      );
    },

    reply: () => {
      const slip = find(".aa-slip");
      if (!isFull()) return fade(slip, 180, 160);
      play(
        slip,
        [
          {
            opacity: 0,
            transform: `translateX(${side() * 70}px) rotate(${side() * 1.2}deg)`,
          },
          { opacity: 1, offset: 0.4 },
          { opacity: 1, transform: "none" },
        ],
        { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
    },

    drop: () => {
      const slip = find(".aa-pile li:last-child");
      if (!isFull()) return fade(slip);
      const from = small.matches ? { x: 60, y: -96 } : { x: 220, y: -46 };
      const lean = small.matches ? 5 : 7;
      play(
        slip,
        [
          {
            transform: shift(
              { x: -side() * from.x, y: from.y },
              ` rotate(${-side() * lean}deg)`,
            ),
            opacity: 0,
          },
          { opacity: 1, offset: 0.3 },
          { transform: "translateY(-5px) scale(1.03)", offset: 0.82 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 520, easing: "cubic-bezier(.3,.7,.3,1)" },
        () => {
          play(
            find(".aa-bell img"),
            [0, -7, 6, -4, 3, -1, 0].map((angle) => ({
              transform: `rotate(${angle}deg)`,
            })),
            { duration: 420 },
          );
          play(
            find(".aa-ring"),
            [
              { transform: "scale(.7)", opacity: 0.95 },
              { transform: "scale(1.9)", opacity: 0 },
            ],
            { duration: 700, easing: "cubic-bezier(.2,.6,.3,1)" },
          );
        },
      );
    },

    bring: (from, to) => {
      if (from === to || !small.matches) return;
      const file = fileOf(to);
      if (!isFull()) return fade(file);
      const tab = find(`[data-tab="${to}"]`)?.getBoundingClientRect();
      const box = file?.getBoundingClientRect();
      if (!tab || !box) return;
      const x = tab.left + tab.width / 2 - box.left - box.width / 2;
      const y = tab.bottom - box.top - box.height * 0.3;
      play(
        file,
        [
          { transform: shift({ x, y }, " scale(.42)"), opacity: 0.4 },
          { opacity: 1, offset: 0.4 },
          { transform: "none", opacity: 1 },
        ],
        { duration: 340, easing: "cubic-bezier(.2,.8,.3,1)" },
      );
      play(
        fileOf(from),
        [
          { opacity: 1, visibility: "visible" },
          { opacity: 0, visibility: "visible" },
        ],
        { duration: 200 },
      );
    },

    leave: (paper, box, from = { x: 0, y: 0 }) => {
      const hole = find(`[data-paper="${paper}"] .aa-hole`);
      if (!isFull()) return fade(hole);
      const pulled = Math.hypot(from.x, from.y);
      const isThrown = pulled > thrown;
      const to = isThrown
        ? { x: (from.x / pulled) * 1400, y: (from.y / pulled) * 1400 }
        : wayOut(paper, box);
      hold(paper, true);
      fade(hole, 420);
      // The paper is already gone, so its last way has to be seen.
      play(
        sheetOf(paper),
        [
          { transform: shift(from), visibility: "visible" },
          ...(isThrown
            ? []
            : [{ transform: "translateY(3px) rotate(.6deg)", offset: 0.16 }]),
          {
            transform: shift(to, ` rotate(${side() * 5}deg)`),
            visibility: "visible",
          },
        ],
        { duration: 480, easing: "cubic-bezier(.5,.05,.75,.6)" },
        () => hold(paper, false),
      );
    },

    comeBack: (paper, box) => {
      if (!isFull()) return fade(sheetOf(paper));
      hold(paper, true);
      play(
        sheetOf(paper),
        [
          {
            transform: shift(wayOut(paper, box), ` rotate(${side() * 5}deg)`),
          },
          { transform: "translate(0,-4px) scale(1.02)", offset: 0.8 },
          { transform: "none" },
        ],
        { duration: 560, easing: "cubic-bezier(.2,.75,.3,1)" },
        () => hold(paper, false),
      );
    },

    snapBack: (paper, from) =>
      play(
        sheetOf(paper),
        [{ transform: shift(from) }, { transform: "none" }],
        { duration: 420, easing: "cubic-bezier(.3,1.35,.5,1)" },
      ),

    scrollToDesk: () => {
      const behavior = glideAt(readLevel());
      if (!small.matches) {
        // On a low window the reply may lie under the edge.
        const reply = find(".aa-reply")?.getBoundingClientRect();
        const desk = find(".aa-desk")?.getBoundingClientRect();
        if (!reply || !desk) return;
        const under = reply.bottom - innerHeight + 8;
        if (under > 4)
          scrollBy({ top: Math.min(under, desk.top - headerRoom), behavior });
        return;
      }
      const list = find(".aa-asks");
      const chosen = find(".aa-ask:has(:checked)")?.getBoundingClientRect();
      if (!list || !chosen) return;
      const box = list.getBoundingClientRect();
      const room = parseFloat(getComputedStyle(list).paddingInlineStart);
      const left =
        side() < 0
          ? chosen.right - box.right + room
          : chosen.left - box.left - room;
      list.scrollBy({ left, behavior });
      // The messages stand under the header. On a low screen a little more goes
      // up, so the reply has its place too, but never the paper.
      const slip = find(".aa-slip")?.getBoundingClientRect().bottom ?? 0;
      const desk = find(".aa-desk")?.getBoundingClientRect().top ?? 0;
      const top = Math.max(
        box.top - headerRoom,
        Math.min(slip - innerHeight + 8, desk - headerRoom),
      );
      if (Math.abs(top) > 4) scrollBy({ top, behavior });
    },
  };
}
