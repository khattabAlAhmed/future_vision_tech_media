import { readLevel, subscribeMotion } from "@/components/motion/motion-store";

import { createMoves } from "./desk-moves";
import type { Desk, DeskAction } from "./desk-state";
import type { Spot } from "./lamp";
import { createLamp } from "./lamp-engine";
import { watchAwake } from "./screen";
import { answerTo, fixedPaper, type AskName, type PaperName } from "./showroom";

// Plays what the visitor starts at the desk (spec 0023.4, AC-A2 to AC-A5), in
// the lamp's own time: it goes to a paper, a line is marked, a step is
// printed. The state itself is desk-state.ts, so a press in the middle of all
// this lands the rest at once and nothing piles up.

export interface DeskShow {
  ask: (ask: AskName) => void;
  take: (paper: PaperName) => void;
  back: (paper: PaperName) => void;
  /** Turns to a paper by its name, on a phone. */
  look: (paper: PaperName) => void;
  /** A paper pulled by hand, and the lamp moved by hand. */
  pull: (event: PointerEvent, paper: PaperName) => void;
  grab: (event: PointerEvent) => void;
  stop: () => void;
}

/** How long each part takes, in milliseconds. */
const beats = {
  read: 170,
  /** Over the place where the paper should be. */
  empty: 620,
  look: 520,
  find: 640,
  none: 480,
  nextLine: 230,
  mark: 330,
  /** Below the full level: the lamp goes out before it is somewhere else. */
  dark: 190,
  /** After a hand let go of the lamp. */
  home: 3200,
} as const;

export function startDesk(
  stage: HTMLElement,
  {
    act,
    read,
    onFit,
  }: {
    /** Changes the state and draws it before it returns. */
    act: (action: DeskAction) => void;
    read: () => Desk;
    /** The desk has another size, or its words have. */
    onFit: () => void;
  },
): DeskShow | null {
  const lamp = createLamp(stage);
  if (!lamp) return null;
  const moves = createMoves(stage);
  let beat = 0;
  let home = 0;
  let isAwake = true;
  let isStopped = false;
  let pulling: AbortController | null = null;

  /** Stopped by `halt`, and then what waits for it never goes on. */
  const pause = (ms: number) =>
    new Promise<void>((resolve) => {
      beat = window.setTimeout(resolve, ms);
    });
  const halt = () => {
    clearTimeout(beat);
    pulling?.abort();
    moves.settle();
  };

  /** Over the answer of the last question, or over its empty place. */
  const rest = () => {
    clearTimeout(home);
    const { paper, lines } = answerTo(read().run);
    lamp.read(paper, lines.at(-1));
  };
  /** Over a paper the visitor turned to, and its marked line if it has one. */
  const turnTo = (paper: PaperName) => {
    clearTimeout(home);
    const answer = answerTo(read().run);
    lamp.read(paper, answer.paper === paper ? answer.lines[0] : undefined);
  };
  const finish = () => {
    halt();
    if (read().run.isDone) return;
    act({ type: "land" });
    rest();
  };
  const settle = () => {
    finish();
    lamp.settle();
  };

  const print = () => {
    act({ type: "print" });
    moves.print();
  };
  const show = (paper: PaperName, line?: number) => {
    const { front } = read();
    act({ type: "show", paper });
    moves.bring(front, paper);
    lamp.read(paper, line);
  };
  const conclude = () => {
    const had = read().tray.length;
    act({ type: "land" });
    moves.reply();
    if (read().tray.length > had) moves.drop();
  };

  const search = async () => {
    const { paper, outcome, looks, lines } = answerTo(read().run);
    const isMissing = outcome === "missing";
    print();
    await pause(beats.read);
    if (isMissing) {
      show(paper);
      await pause(beats.empty);
    }
    for (const name of looks) {
      const isIt = name === paper;
      show(name, isIt ? lines[0] : undefined);
      print();
      await pause(isIt ? beats.find : beats.look);
    }
    if (isMissing) {
      show(paper);
      print();
      await pause(beats.none);
    }
    for (const [i, line] of lines.entries()) {
      if (i > 0) {
        lamp.read(paper, line);
        await pause(beats.nextLine);
      }
      act({ type: "ink" });
      print();
      await pause(beats.mark);
    }
    print();
    conclude();
  };

  /** The same without the way there. */
  const change = async () => {
    lamp.off();
    await pause(beats.dark);
    conclude();
    moves.print();
    rest();
    lamp.on();
  };

  const ask = (name: AskName) => {
    halt();
    clearTimeout(home);
    const letGo = moves.liftTape();
    act({ type: "ask", ask: name });
    moves.scrollToDesk();
    const level = readLevel();
    if (level === "still" || !isAwake) {
      act({ type: "land" });
      rest();
      return;
    }
    letGo();
    void (level === "full" ? search() : change());
  };

  const buttonOf = (paper: PaperName, name: "take" | "back") =>
    stage.querySelector<HTMLElement>(`[data-paper="${paper}"] .aa-${name}`);

  const take = (paper: PaperName, from?: Spot) => {
    finish();
    act({ type: "take", paper });
    buttonOf(paper, "back")?.focus({ preventScroll: true });
    moves.leave(paper, lamp.boxOf(paper), from);
  };

  const back = (paper: PaperName) => {
    finish();
    act({ type: "back", paper });
    turnTo(paper);
    buttonOf(paper, "take")?.focus({ preventScroll: true });
    moves.comeBack(paper, lamp.boxOf(paper));
  };

  const pull = (event: PointerEvent, paper: PaperName) => {
    const file = stage.querySelector(`[data-paper="${paper}"]`);
    const sheet = file?.querySelector<HTMLElement>(".aa-sheet");
    if (event.button !== 0 || readLevel() !== "full" || !file || !sheet) return;
    if (paper === fixedPaper || read().away.includes(paper)) return;
    const control = new AbortController();
    const { signal } = control;
    let at: Spot = { x: 0, y: 0 };
    let isPulled = false;
    pulling?.abort();
    signal.addEventListener("abort", () => {
      pulling = null;
      file.removeAttribute("data-held");
      sheet.style.transform = "";
    });
    const move = ({ clientX, clientY }: PointerEvent) => {
      at = { x: clientX - event.clientX, y: clientY - event.clientY };
      if (!isPulled) {
        if (Math.hypot(at.x, at.y) <= 7) return;
        isPulled = true;
        finish();
        pulling = control;
        sheet.setPointerCapture(event.pointerId);
        file.toggleAttribute("data-held", true);
      }
      const lean = Math.min(5, Math.max(-5, at.x / 90));
      sheet.style.transform = `translate(${at.x}px,${at.y}px) rotate(${lean}deg)`;
    };
    const drop = ({ type }: PointerEvent) => {
      control.abort();
      if (!isPulled) return;
      const wide = lamp.boxOf(paper)?.width ?? 0;
      if (type === "pointerup" && Math.hypot(at.x, at.y) > wide / 2)
        take(paper, at);
      else moves.snapBack(paper, at);
    };
    addEventListener("pointermove", move, { signal });
    addEventListener("pointerup", drop, { signal });
    addEventListener("pointercancel", drop, { signal });
  };

  /* --------------------------------------------------- sizes and the tab */

  const fit = () => {
    lamp.fit();
    onFit();
  };
  const watched = [".aa-desk", ".aa-intro", ".aa-customer"].flatMap(
    (query) => stage.querySelector<HTMLElement>(query) ?? [],
  );
  const measure = () =>
    watched
      .map(
        ({ offsetWidth, offsetHeight, offsetTop }) =>
          `${offsetWidth} ${offsetHeight} ${offsetTop}`,
      )
      .join();
  let wide = stage.clientWidth;
  let size = measure();
  const sizes = new ResizeObserver(() => {
    const now = measure();
    if (now === size) return;
    size = now;
    // Another width is another layout, so nothing goes on in the old one.
    if (stage.clientWidth !== wide) finish();
    wide = stage.clientWidth;
    fit();
  });
  for (const element of watched) sizes.observe(element);
  void document.fonts.ready.then(() => {
    if (!isStopped) fit();
  });
  const unwatch = watchAwake(stage, (now) => {
    isAwake = now;
    if (now) return;
    settle();
    rest();
    lamp.settle();
  });

  // Another motion level in the middle of an answer.
  let level = readLevel();
  const unsubscribe = subscribeMotion(() => {
    if (readLevel() === level) return;
    level = readLevel();
    settle();
  });

  rest();
  if (readLevel() === "full") lamp.enter();
  else lamp.on();

  return {
    ask,
    take: (paper) => take(paper),
    back,
    look: (paper) => {
      finish();
      const { front } = read();
      act({ type: "look", paper });
      moves.bring(front, paper);
      turnTo(paper);
    },
    pull,
    grab: (event) => {
      if (event.button !== 0 || readLevel() !== "full") return;
      clearTimeout(home);
      finish();
      lamp.grab(event, () => {
        home = window.setTimeout(rest, beats.home);
      });
    },
    stop: () => {
      isStopped = true;
      halt();
      clearTimeout(home);
      unwatch();
      unsubscribe();
      sizes.disconnect();
      lamp.stop();
    },
  };
}
