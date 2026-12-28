import { readLevel } from "@/components/motion/motion-store";

import { createSteam, type Steam } from "./film-engine";
import { lightOf } from "./light";
import { shotPictures } from "./pictures";
import {
  advertSeconds,
  firstAt,
  frameBox,
  lastStage,
  onRoad,
  shotAt,
  shotSeconds,
  sidesOf,
  startOf,
} from "./road-state";
import { clamp, ease, phoneScreen, watchAwake } from "./screen";

// Moves the divider, plays the advert and lets the steam rise in the third
// shot (spec 0023.7, AC-V8). Where the divider stands is one number from 0 to
// 3 in --vp-at, and sections.css places the four stages by it.

export interface RoadEngine {
  /** Puts the divider somewhere at once. */
  moveTo: (at: number) => void;
  /** Lets it glide there. At `still` it is there at once. */
  glideTo: (at: number, time?: number) => Promise<void>;
  /** A hand that moves the divider. */
  grab: (event: PointerEvent) => void;
  /** Cuts the shot to a shape. A quick cut shows no movement. */
  cut: (frame: number, shot: number, isQuick: boolean) => void;
  /** Plays all four shots. Returns what stops it. */
  play: () => () => void;
  stop: () => void;
}

export interface RoadEvents {
  /** The divider passes another stage. */
  onPass: (stage: number) => void;
  /** The visitor sends it to a place by hand. */
  onHead: (at: number) => void;
  /** The advert goes on to a shot. It is drawn before this returns. */
  onRoll: (shot: number) => void;
  /** The advert is over, or nobody sees it any more. */
  onEnd: () => void;
}

/** The shot that has steam. */
const steamShot = 2;
/** The camera's movement in each shot, from its first moment to its last. */
const moves = [
  ["scale(1.02)", "scale(1.1) translateY(1.6%)"],
  ["scale(1.1) translate(1.6%, -2%)", "scale(1.05) translate(-0.6%, 1.6%)"],
  ["scale(1.12)", "scale(1.02)"],
  ["scale(1.03)", "scale(1.1)"],
] as const;

export function startRoad(
  root: HTMLElement,
  { onPass, onHead, onRoll, onEnd }: RoadEvents,
): RoadEngine | null {
  const film = root.querySelector<HTMLElement>(".vp-film");
  const range = root.querySelector<HTMLInputElement>(".vp-track input");
  const camera = root.querySelector<HTMLElement>(".vp-move");
  const mist = root.querySelector<HTMLCanvasElement>(".vp-steam");
  if (!film || !range || !camera || !mist) return null;
  let at = firstAt;
  let stage = Math.round(at);
  let isLeaving = false;
  let shot = 0;
  let frame = 0;
  let width = 0;
  let gliding = 0;
  /** Lets go of whoever waits for the glide. */
  let finish = () => {};
  let holding: AbortController | null = null;
  let isAwake = false;
  let playing: AbortController | null = null;
  let running: Animation[] = [];

  /* ----------------------------------------------------------- the divider */

  const moveTo = (to: number): void => {
    const next = onRoad(to);
    // Exactly on a stage the line stays at the edge it came from.
    if (next !== at) isLeaving = next < at;
    at = next;
    const { share } = sidesOf(at, isLeaving);
    root.style.setProperty("--vp-at", at.toFixed(4));
    root.style.setProperty("--vp-share", share.toFixed(4));
    if (Math.abs(Number(range.value) - at) > 0.011) range.value = String(at);
    // On a phone the grip goes up, out of the way of the words.
    film.toggleAttribute("data-up", at > 2.6);
    const near = Math.round(at);
    if (near !== stage) onPass((stage = near));
    breathe();
  };

  const halt = () => {
    cancelAnimationFrame(gliding);
    holding?.abort();
    finish();
  };
  function glideTo(to: number, time = 850): Promise<void> {
    halt();
    const from = at;
    const way = Math.abs(to - from);
    const level = readLevel();
    if (level === "still" || way === 0) {
      moveTo(to);
      return Promise.resolve();
    }
    const whole = (level === "full" ? time : 260) * Math.sqrt(way);
    const began = performance.now();
    return new Promise((resolve) => {
      finish = resolve;
      const step = (now: number) => {
        const share = clamp((now - began) / whole, 0, 1);
        moveTo(share < 1 ? from + (to - from) * ease(share) : to);
        if (share < 1) gliding = requestAnimationFrame(step);
        else resolve();
      };
      gliding = requestAnimationFrame(step);
    });
  }

  const grab = (event: PointerEvent): void => {
    if (event.button !== 0) return;
    halt();
    const { left, right } = film.getBoundingClientRect();
    const isRtl = getComputedStyle(film).direction === "rtl";
    const shareOf = ({ clientX }: PointerEvent) =>
      clamp((isRtl ? right - clientX : clientX - left) / (right - left), 0, 1);
    // On a stage the line waits at one edge. Which one, the hand decides.
    const near = Math.round(at);
    const isWhole = Math.abs(at - near) < 0.01;
    const from = isWhole
      ? clamp(shareOf(event) < 0.5 ? near : near - 1, 0, lastStage - 1)
      : Math.floor(at);
    let isMoved = false;
    holding = new AbortController();
    const { signal } = holding;
    film.setPointerCapture(event.pointerId);
    const send = (to: number) => {
      onHead(to);
      return to;
    };
    film.addEventListener(
      "pointermove",
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        if (!isMoved && Math.abs(move.clientX - event.clientX) < 4) return;
        isMoved = true;
        moveTo(send(from + shareOf(move)));
      },
      { signal },
    );
    const release = (end: PointerEvent) => {
      if (end.pointerId !== event.pointerId) return;
      holding?.abort();
      if (!isMoved && end.type === "pointerup")
        void glideTo(send(from + shareOf(event)), 600);
    };
    film.addEventListener("pointerup", release, { signal });
    film.addEventListener("pointercancel", release, { signal });
  };

  /* ------------------------------------------------- the shape of the frame */

  const place = (): void => {
    const table = { width: film.clientWidth, height: film.clientHeight };
    width = table.width;
    const box = frameBox(table, frame, shotPictures[shot]?.focus[0] ?? 0.5);
    film.style.setProperty("--vp-picture", `${box.picture.toFixed(1)}px`);
    film.style.setProperty("--vp-left", `${box.left.toFixed(1)}px`);
    film.style.setProperty("--vp-right", `${box.right.toFixed(1)}px`);
    film.style.setProperty(
      "--vp-width",
      frame === 0 ? "100%" : `${box.width.toFixed(1)}px`,
    );
  };
  const sizes = new ResizeObserver(() => {
    if (film.clientWidth === width) return;
    film.dataset.quick = "";
    place();
  });
  sizes.observe(film);

  /* --------------------------------------------------- the steam of shot 3 */

  let steam: Steam | null = null;
  let steaming = 0;
  let clock = 20;
  let drawn = 0;

  const drawSteam = (now: number): void => {
    steaming = 0;
    if (!steam) {
      mist.width = matchMedia(phoneScreen).matches ? 480 : 800;
      mist.height = (mist.width * 9) / 16;
      steam = createSteam(mist);
      if (!steam) return;
    }
    const isFull = readLevel() === "full";
    if (!drawn || now - drawn > 31) {
      const passed = drawn ? Math.min(0.05, (now - drawn) / 1000) : 0;
      if (isFull) clock += passed;
      steam.draw(shotPictures[steamShot].steam, lightOf(3000), clock, 0.9);
      drawn = now;
    }
    if (isFull) breathe();
  };
  function breathe(): void {
    const isNeeded = shot === steamShot && at > 2.02 && isAwake;
    if (isNeeded && !steaming) steaming = requestAnimationFrame(drawSteam);
    if (!isNeeded) {
      cancelAnimationFrame(steaming);
      steaming = 0;
      drawn = 0;
    }
  }
  const onLost = (event: Event) => {
    event.preventDefault();
    steam = null;
  };
  mist.addEventListener("webglcontextlost", onLost);
  mist.addEventListener("webglcontextrestored", breathe);

  /* ------------------------------------------------------------ the advert */

  /** The final pictures are ready before the first of them plays. */
  function getPictures(): Promise<unknown> {
    const isAvif = root
      .querySelector<HTMLImageElement>(".vp-shots img")
      ?.currentSrc.endsWith(".avif");
    const [first] = shotPictures;
    return Promise.allSettled(
      [first.later, ...shotPictures.map(({ final }) => final)].map((each) => {
        const picture = new Image();
        picture.src = (isAvif ? each.avif : each.webp).src;
        return picture.decode();
      }),
    );
  }
  const move = (
    element: Element | null | undefined,
    keyframes: Keyframe[],
    options: KeyframeAnimationOptions,
  ) => {
    if (element) running.push(element.animate(keyframes, options));
  };
  const rest = () => {
    for (const animation of running) animation.cancel();
    running = [];
  };

  function animate(now: number): void {
    rest();
    const duration = (shotSeconds[now] ?? 0) * 1000;
    const [from, to] = moves[now] ?? moves[0];
    if (readLevel() === "full")
      move(camera, [{ transform: from }, { transform: to }], {
        duration: duration + 200,
        fill: "forwards",
      });
    // The windows of the city light up.
    move(
      root.querySelector(".vp-lit"),
      [
        { opacity: 0 },
        { opacity: 0, offset: 0.12 },
        { opacity: 1, offset: 0.8 },
        { opacity: 1 },
      ],
      { duration },
    );
    move(
      root.querySelector(".vp-words"),
      [
        { opacity: 0 },
        { opacity: 0, offset: 0.16 },
        { opacity: 1, offset: 0.22 },
        { opacity: 1 },
      ],
      { duration },
    );
    const share = (at: number) => `scaleX(${startOf(at) / advertSeconds})`;
    move(
      root.querySelector(".vp-clock i"),
      [{ transform: share(now) }, { transform: share(now + 1) }],
      { duration, fill: "forwards" },
    );
  }

  function play(): () => void {
    playing?.abort();
    const own = new AbortController();
    playing = own;
    let timer = 0;
    const roll = (time: number) => {
      if (own.signal.aborted) return;
      const now = shotAt(time);
      if (!now) return onEnd();
      onRoll(now.shot);
      animate(now.shot);
      timer = window.setTimeout(() => roll(now.ends), (now.ends - time) * 1000);
    };
    void glideTo(lastStage, 500)
      .then(getPictures)
      .then(() => roll(0));
    own.signal.addEventListener("abort", () => {
      clearTimeout(timer);
      rest();
    });
    return () => own.abort();
  }

  const stopSeeing = watchAwake(film, (is) => {
    isAwake = is;
    breathe();
    if (!is) onEnd();
  });

  return {
    moveTo(to) {
      halt();
      moveTo(to);
    },
    glideTo,
    grab,
    cut(toFrame, toShot, isQuick) {
      const isOther = toFrame !== frame;
      frame = toFrame;
      shot = toShot;
      film.toggleAttribute("data-quick", isQuick);
      place();
      breathe();
      if (isOther && !isQuick && readLevel() === "full")
        root
          .querySelector(".vp-words")
          ?.animate(
            [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }],
            600,
          );
    },
    play,
    stop() {
      halt();
      playing?.abort();
      stopSeeing();
      sizes.disconnect();
      cancelAnimationFrame(steaming);
      steaming = 0;
      isAwake = false;
      mist.removeEventListener("webglcontextlost", onLost);
      mist.removeEventListener("webglcontextrestored", breathe);
      steam?.free();
      steam = null;
      moveTo(firstAt);
    },
  };
}
