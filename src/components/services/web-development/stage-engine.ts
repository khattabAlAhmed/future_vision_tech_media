import type { Direction } from "@/lib/i18n/editions";
import type { MotionLevel } from "@/lib/motion/level";

import { isOpenAfter, isOpenAfterKey, type Release } from "./handle";
import {
  restGoal,
  restState,
  settledState,
  stagePose,
  stageStyles,
  stepStage,
  turnFramePosition,
  type Bar,
  type Box,
  type StageGoal,
  type StageLayer,
  type StageParts,
} from "./pose";

// Moves the stage (spec 0023.1, AC-W2 to AC-W4): the handle, the pointer, the
// keys, and one loop that writes the pose straight onto the elements. React
// draws them once and only hears which layer is on show. The finished server
// markup is the whole page, so at rest there is nothing here to undo.

/** What the buttons and the line of text say. */
export interface StageView {
  isOpen: boolean;
  focus: StageLayer | null;
}

export const wholeView: StageView = { isOpen: false, focus: null };

export interface StageOptions {
  dir: Direction;
  level: MotionLevel;
  /** The pictures of the turn, for this reading direction. */
  turnSrc: string;
  onView: (view: StageView) => void;
}

export interface StageEngine {
  show: (view: StageView) => void;
  setLevel: (level: MotionLevel) => void;
  stop: () => void;
}

/** The small movement that shows the page is made of pieces. */
const hint = { after: 1500, open: 0.2, length: 520 };
/** The width of a bar in stage.css. */
const barWidth = 100;
/** A hand that moved less than this pressed and did not drag. */
const tapReach = 4;
/** A tap's own mouse events reach the handle a moment after the finger. */
const tapEcho = 600;

interface Hand {
  wasOpen: boolean;
  x: number;
  y: number;
  release: Release;
  /** When it let go, or null while it still holds the handle. */
  leftAt: number | null;
}

/** Where an element stands on the page before any transform. */
function boxIn(page: HTMLElement, element: HTMLElement): Box {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = element;
  while (node && node !== page) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x, y, width: element.offsetWidth, height: element.offsetHeight };
}

/**
 * A bar stretched to its length. A new width in every frame would be a new
 * layout each time, and would count as a layout shift.
 */
const barStyle = (bar: Bar | undefined, above: number) =>
  bar && {
    transform: `translate3d(${bar.x.toFixed(2)}px, ${(bar.y - above).toFixed(2)}px, ${bar.z.toFixed(2)}px) rotateY(90deg) translateX(${(-bar.length / 2).toFixed(2)}px) scaleX(${(bar.length / barWidth).toFixed(4)})`,
    opacity: bar.opacity,
  };

export function startStage(
  root: HTMLElement,
  { dir, level: firstLevel, turnSrc, onView }: StageOptions,
): StageEngine | null {
  const all = (name: string) => [
    ...root.querySelectorAll<HTMLElement>(`.${name}`),
  ];
  const [rig, flow, say, picture, emblem, turn, floor, lever] = [
    "ws-rig",
    "ws-flow",
    "ws-say",
    "ws-picture",
    "ws-emblem",
    "ws-turn",
    "ws-floor",
    "ws-lever",
  ].map((name) => all(name)[0]);
  const range = lever?.querySelector("input");
  if (!rig || !flow || !say || !picture || !emblem || !turn || !floor) {
    return null;
  }
  if (!lever || !range) return null;
  const plates = all("ws-plate");
  const rods = all("ws-rod");
  const wires = all("ws-wire");

  let level = firstLevel;
  let state = restState;
  let goal: StageGoal = restGoal;
  let view = wholeView;
  let parts: StageParts | null = null;
  let frame = 0;
  let last = 0;
  let isOnScreen = true;
  let isSettled = true;
  let hand: Hand | null = null;
  let isTouched = false;
  let turnState: "none" | "asked" | "ready" = "none";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const listeners = new AbortController();
  const { signal } = listeners;

  // --------------------------------------------------------------- the pose

  /** Every layer puts its version of a part exactly where the page has it. */
  const place = () => {
    const found: Record<string, Box> = {};
    for (const part of flow.querySelectorAll<HTMLElement>("[data-part]")) {
      found[part.dataset.part ?? ""] = boxIn(flow, part);
    }
    const column = boxIn(flow, say);
    const { headline, picture: frameBox } = found;
    if (!headline || !frameBox) return;
    const wide = { x: column.x, width: column.width };
    found.headline = { ...headline, ...wide };
    if (found.path) found.path = { ...found.path, ...wide };
    parts = {
      headline: found.headline,
      intro: found.intro ?? found.headline,
      picture: frameBox,
    };
    for (const copy of rig.querySelectorAll<HTMLElement>("[data-at]")) {
      const box = found[copy.dataset.at ?? ""];
      if (!box) continue;
      // Real places in 3D space, so left and right are meant.
      copy.style.left = `${box.x}px`;
      copy.style.top = `${box.y}px`;
      copy.style.width = `${box.width}px`;
      copy.style.height = `${box.height}px`;
    }
  };

  const draw = () => {
    if (!parts) place();
    if (!parts) return;
    const size = { width: root.clientWidth, height: root.clientHeight };
    const pose = stagePose(size, parts, dir, state);
    const styles = stageStyles(pose);
    const wear = (
      element: HTMLElement | undefined,
      style: Record<string, string | number> | undefined,
    ) => element && Object.assign(element.style, style);
    root.style.setProperty("--o", pose.openness.toFixed(3));
    wear(rig, styles.rig);
    for (const plate of plates) {
      const index = Number(plate.dataset.index) as 0 | 1 | 2 | 3;
      wear(plate, styles.plates[index]);
    }
    // The text and the picture lie on their layers, a hair in front of them.
    const [content, design] = styles.plates;
    const over = (transform: string) =>
      pose.flat ? "none" : `${transform} translateZ(1px)`;
    wear(say, { ...content, transform: over(content.transform) });
    wear(picture, { ...design, transform: over(design.transform) });
    wear(emblem, styles.emblem);
    rods.forEach((rod, index) => wear(rod, barStyle(pose.rods[index], 4)));
    wires.forEach((wire, index) => wear(wire, barStyle(pose.wires[index], 0)));
    wear(floor, styles.floor);
    const hasTurn =
      turnState === "ready" && level === "full" && pose.emblem.frame > 0;
    emblem.toggleAttribute("data-turned", hasTurn && !pose.flat);
    if (hasTurn) {
      turn.style.backgroundPosition = turnFramePosition(pose.emblem.frame);
    }
    root.toggleAttribute("data-apart", !pose.flat);
  };

  /** A hidden tab gets no frames at all, so only the screen is asked here. */
  const run = () => {
    if (frame || isSettled || !isOnScreen) return;
    frame = requestAnimationFrame((now) => {
      frame = 0;
      // The light level takes the short way: twice as fast.
      const pace = level === "light" ? 2 : 1;
      const next = stepStage(state, goal, last ? (now - last) * pace : 16.7);
      state = next.state;
      isSettled = next.done;
      last = isSettled ? 0 : now;
      draw();
      run();
    });
  };
  const go = (next: Partial<StageGoal>) => {
    goal = { ...goal, ...next };
    if (level === "still") {
      state = settledState(goal);
      isSettled = true;
      draw();
    } else {
      isSettled = false;
      run();
    }
  };

  // ------------------------------------------------------------- the handle

  const setKnob = (value: number) => {
    lever.style.setProperty("--at", String(value / 100));
  };
  const tell = (next: StageView) => {
    if (next.isOpen === view.isOpen && next.focus === view.focus) return;
    view = next;
    onView(next);
  };

  /** The turn loads on the first touch, and the still V waits for it. */
  const askForTurn = () => {
    root.toggleAttribute("data-warm", true);
    if (turnState !== "none" || level !== "full") return;
    turnState = "asked";
    const image = new Image();
    image.src = turnSrc;
    image.decode().then(
      () => {
        if (signal.aborted) return;
        turn.style.backgroundImage = `url(${turnSrc})`;
        turnState = "ready";
        draw();
      },
      // The next touch may try again. Until then the V keeps its front.
      () => {
        turnState = "none";
      },
    );
  };

  const show = (next: StageView) => {
    clearTimeout(timer);
    isTouched = true;
    if (next.isOpen) askForTurn();
    else {
      // What only the open page has goes away, and focus never goes with it.
      const held = document.activeElement;
      if (held?.closest("[data-when-open]") && root.contains(held)) {
        range.focus({ preventScroll: true });
      }
    }
    range.value = next.isOpen ? "100" : "0";
    setKnob(next.isOpen ? 100 : 0);
    tell(next);
    go({ open: next.isOpen ? 1 : 0, focus: next.focus });
  };
  const open = (isOpen: boolean) => show({ isOpen, focus: null });

  const isHeld = (time: number) =>
    hand !== null && (hand.leftAt === null || time - hand.leftAt < tapEcho);
  const settle = () => {
    if (!hand) return;
    open(isOpenAfter(hand.release, hand.wasOpen, Number(range.value)));
  };

  range.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      clearTimeout(timer);
      isTouched = true;
      hand = {
        wasOpen: view.isOpen,
        x: event.clientX,
        y: event.clientY,
        release: "tap",
        leftAt: null,
      };
      askForTurn();
    },
    { signal },
  );
  window.addEventListener(
    "pointermove",
    (event) => {
      if (hand && hand.leftAt === null) {
        const way = Math.hypot(event.clientX - hand.x, event.clientY - hand.y);
        if (way > tapReach) hand.release = "drag";
        return;
      }
      if (level !== "full" || event.pointerType !== "mouse") return;
      if (!view.isOpen || !root.contains(event.target as Node)) return;
      const side = dir === "rtl" ? -1 : 1;
      go({ tilt: (event.clientX / window.innerWidth - 0.5) * side * 0.3 });
    },
    { passive: true, signal },
  );
  const letGo = (event: PointerEvent) => {
    if (!hand || hand.leftAt !== null) return;
    if (event.type === "pointercancel") hand.release = "scroll";
    hand.leftAt = event.timeStamp;
    // A mouse press waits for its click, as the browser may still move the
    // value. On a touch screen the browser's slider keeps the click for itself.
    if (hand.release !== "tap" || event.pointerType !== "mouse") settle();
  };
  window.addEventListener("pointerup", letGo, { signal });
  window.addEventListener("pointercancel", letGo, { signal });
  range.addEventListener(
    "input",
    (event) => {
      const value = Number(range.value);
      if (!isHeld(event.timeStamp)) {
        // A screen reader moves a range by a small step: that means all the way.
        open(value > (view.isOpen ? 100 : 0));
        return;
      }
      if (hand?.release === "scroll") return;
      setKnob(value);
      tell({ ...view, focus: null });
      go({ open: value / 100, focus: null });
    },
    { signal },
  );
  for (const type of ["change", "click"] as const) {
    range.addEventListener(
      type,
      (event) => {
        if (isHeld(event.timeStamp)) settle();
      },
      { signal },
    );
  }
  range.addEventListener("focus", askForTurn, { signal });
  range.addEventListener(
    "pointerenter",
    (event) => {
      if (event.pointerType === "mouse") askForTurn();
    },
    { signal },
  );
  range.addEventListener(
    "keydown",
    (event) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const next = isOpenAfterKey(event.key, view.isOpen, dir);
      if (next === null) return;
      event.preventDefault();
      if (event.repeat) return;
      if (next !== view.isOpen || view.focus) open(next);
    },
    { signal },
  );

  // -------------------------------------------------------- the page around

  const face = () => {
    if (goal.tilt) go({ tilt: 0 });
  };
  root.addEventListener("pointerleave", face, { signal });
  document.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (!view.isOpen && goal.open === 0) return;
      const { top, bottom } = root.getBoundingClientRect();
      const isInView = bottom > 0 && top < window.innerHeight;
      if (isInView || root.contains(document.activeElement)) open(false);
    },
    { signal },
  );
  // In the page taken apart, a press on a layer brings it forward. Before the
  // links in it hear of it: they work again once their layer is in front.
  rig.addEventListener(
    "click",
    (event) => {
      if (!view.isOpen || view.focus) return;
      const target = event.target as Element;
      if (target.closest("input, button, label")) return;
      const layer = target.closest<HTMLElement>("[data-layer]")?.dataset.layer;
      if (!layer) return;
      event.preventDefault();
      event.stopPropagation();
      show({ isOpen: true, focus: layer as StageLayer });
    },
    { capture: true, signal },
  );

  const onScreen = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? true;
    if (isOnScreen) run();
    else {
      cancelAnimationFrame(frame);
      frame = 0;
      last = 0;
    }
  });
  onScreen.observe(root);
  // New sizes, a font that arrived, another headline: all change a size.
  const sizes = new ResizeObserver(() => {
    parts = null;
    if (root.hasAttribute("data-apart")) draw();
  });
  [root, say, ...flow.querySelectorAll("[data-part]")].forEach((element) =>
    sizes.observe(element),
  );

  // --------------------------------------------------------------- the hint

  const nudge = () => {
    if (isTouched || level !== "full" || !isOnScreen || document.hidden) return;
    if (window.scrollY > 8 || navigator.userActivation?.hasBeenActive) return;
    const move = (value: number) => {
      setKnob(value * 100);
      go({ open: value });
    };
    move(hint.open);
    timer = setTimeout(() => move(0), hint.length);
  };
  for (const type of ["pointerdown", "keydown", "wheel", "touchstart"]) {
    window.addEventListener(type, () => (isTouched = true), {
      passive: true,
      once: true,
      signal,
    });
  }
  const waitForHint = () => {
    timer = setTimeout(nudge, hint.after);
  };
  if (document.readyState === "complete") waitForHint();
  else window.addEventListener("load", waitForHint, { once: true, signal });

  return {
    show,
    setLevel: (next) => {
      if (next === level) return;
      level = next;
      face();
      if (root.hasAttribute("data-apart")) go({});
    },
    stop: () => {
      listeners.abort();
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      onScreen.disconnect();
      sizes.disconnect();
      // A page that Next.js keeps hidden comes back whole, like a new view.
      state = restState;
      if (root.hasAttribute("data-apart")) draw();
      range.value = "0";
      setKnob(0);
      turn.style.backgroundImage = "";
    },
  };
}
