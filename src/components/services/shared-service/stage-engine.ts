import { readLevel } from "@/components/motion/motion-store";

import { filmPlayer, type FilmPlayer, type Frame } from "./film-player";
import type { StageFilm } from "./films";
import {
  clamp,
  ease,
  loadOrder,
  momentAt,
  nearestStage,
  placeAt,
  restFrames,
  stageFrames,
  trackAt,
} from "./stage-state";

// What moves on the stage (spec 0023.9, AC-I5 to AC-I8). The place in the work
// is a number here, outside React: the track, the handle and the canvas follow
// it on every frame. React hears only which stage is the nearest, whether the
// stages are playing, and where a movement came to rest.

export interface StageFilmFiles extends Pick<
  StageFilm,
  "width" | "height" | "rests" | "run" | "themes"
> {
  folder: string;
}

export interface StageEvents {
  onStage: (stage: number) => void;
  onPlaying: (isPlaying: boolean) => void;
  /** The stage to say aloud, and null once the visitor moves on. */
  onRest: (stage: number | null) => void;
}

export interface StageEngine {
  /** A step was pressed. */
  press: (stage: number) => void;
  /** The range itself was moved, with a key or by a screen reader. */
  pick: (stage: number) => void;
  /** Plays all the stages, or stops where it is. */
  play: () => void;
  stop: () => void;
}

/** stage.css changes at the same widths. */
const phoneFilm = "(max-width: 760px)";
const stackedStage = "(max-width: 900px)";

/** How near to the handle a hand takes hold of it, in pixels. */
const reach = 36;
/** The pictures of the turning wheel, and what one turn of a tooth is. */
const wheel = { frames: 6, radius: 28, teeth: 42 };
/** The pause on each stage while they play. */
const pause = 900;

interface Move {
  from: number;
  to: number;
  ms: number;
  start: number | null;
  onEnd?: () => void;
}

interface Hand {
  id: number;
  x: number;
  startX: number;
  startY: number;
  /** From the pointer to the handle, in stages. It fades when `isLoose`. */
  offset: number;
  isLoose: boolean;
  isHolding: boolean;
  isOnTrack: boolean;
  /** The place under a point of the screen. */
  placeOf: (x: number) => number;
}

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));
const isFull = () => readLevel() === "full";
const isStill = () => readLevel() === "still";

/** Everything that moves, or null when the stage has no track. */
function partsOf(root: HTMLElement) {
  const find = <T extends HTMLElement>(name: string) =>
    root.querySelector<T>(`.sv-${name}`);
  const rig = find("rig");
  const scene = find("film");
  const track = find("track");
  const made = find("made");
  const grip = find("grip");
  const canvas = find<HTMLCanvasElement>("canvas");
  return rig && scene && track && made && grip && canvas
    ? { rig, scene, track, made, grip, canvas }
    : null;
}

export function startStage(
  root: HTMLElement,
  film: StageFilmFiles,
  count: number,
  events: StageEvents,
): StageEngine | null {
  const parts = partsOf(root);
  return parts && runStage(root, parts, film, count, events);
}

function runStage(
  root: HTMLElement,
  {
    rig,
    scene,
    track,
    made,
    grip,
    canvas,
  }: NonNullable<ReturnType<typeof partsOf>>,
  film: StageFilmFiles,
  count: number,
  { onStage, onPlaying, onRest }: StageEvents,
): StageEngine {
  const range = track.querySelector("input");
  const lights = [...track.querySelectorAll<HTMLElement>(".sv-lit")];
  const steps = [...root.querySelectorAll<HTMLElement>(".sv-list li")];
  const page = document.documentElement;
  const ends = new AbortController();
  const { signal } = ends;

  const frames = stageFrames(count, film.rests);
  const last = frames[count] ?? 0;
  const loopFrames = Array.from(
    { length: film.run },
    (_, i): Frame => `run-${i}`,
  );
  const phone = matchMedia(phoneFilm);
  const stacked = matchMedia(stackedStage);

  let place = count;
  let target = count;
  let marked = count;
  let move: Move | null = null;
  let hand: Hand | null = null;
  let loop: { step: number; next: number | null } | null = null;
  /** Between two resting frames, where the film itself is not loaded. */
  let fade: { from: number; to: number; start: number; share: number } | null =
    null;
  let still = last;
  let request = 0;
  let before = 0;
  let playing = 0;
  let isTouched = false;
  let isAsked = false;
  let isSeen = true;
  let scrolls = 0;
  let leaving = 0;
  let width = made.getBoundingClientRect().width || 1;
  let player: FilmPlayer | null = null;
  let coming: Promise<void> | null = null;
  let dressed = "";

  const isBusy = () => Boolean(move || hand?.isHolding || loop || fade);
  const wake = () => {
    request ||= requestAnimationFrame(tick);
  };

  /* ------------------------------------------------------------- drawing */

  function tick(now: number) {
    request = 0;
    const passed = Math.min(50, now - before);
    before = now;
    let after: (() => void) | undefined;
    if (move) {
      move.start ??= now;
      const share = move.ms ? clamp((now - move.start) / move.ms, 0, 1) : 1;
      place = move.from + (move.to - move.from) * ease(share);
      if (share === 1) {
        place = move.to;
        after = move.onEnd;
        move = null;
      }
    } else if (hand?.isHolding) {
      if (hand.isLoose) {
        hand.offset *= Math.exp(-passed / 55);
        if (Math.abs(hand.offset) < 0.002) hand.isLoose = false;
      }
      place = clamp(hand.placeOf(hand.x) + hand.offset, 0, count);
      mark(nearestStage(place, count));
    }
    if (loop) {
      loop.next ??= now;
      if (now >= loop.next) {
        loop.step++;
        // Even at first, then slower with every picture until it stands.
        loop.next = now + 100 + Math.max(0, loop.step - film.run + 1) * 18;
        if (loop.step >= film.run * 2) loop = null;
      }
    }
    paint(now);
    after?.();
    if (move || loop || fade || hand?.isLoose) wake();
  }

  /** Puts the moment on the canvas. False while there is nothing to show. */
  function picture(now: number): boolean {
    if (!player) return false;
    if (loop) return player.show(`run-${loop.step % film.run}`);
    if (isFull()) return player.showAt(momentAt(place, frames));
    // With less motion one resting frame gives way to the next.
    const want = frames[move ? target : Math.round(place)] ?? last;
    if (want !== (fade?.to ?? still)) {
      if (isStill() || !player.has(want)) still = want;
      else {
        const from = fade && fade.share > 0.5 ? fade.to : still;
        fade = { from, to: want, start: now, share: 0 };
      }
    }
    if (fade) {
      const { from, to, start } = fade;
      const share = clamp((now - start) / 180, 0, 1);
      if (share < 1) {
        fade.share = share;
        return player.has(from)
          ? player.show(from, to, share)
          : player.showAt(to);
      }
      still = to;
      fade = null;
    }
    return player.showAt(still);
  }

  function paint(now = performance.now()) {
    const share = trackAt(place) / count;
    track.style.setProperty("--p", share.toFixed(5));
    const turned = Math.round(
      ((share * width) / wheel.radius) *
        wheel.teeth *
        (page.dir === "rtl" ? -1 : 1),
    );
    const tooth = ((turned % wheel.frames) + wheel.frames) % wheel.frames;
    grip.style.setProperty("--f", `${tooth}`);
    lights.forEach((light, i) => {
      light.style.opacity = clamp(place - i, 0, 1).toFixed(3);
    });
    const isShown = picture(now);
    // At rest on the finished piece the page's own picture shows, sharper.
    const isAtEnd = place === count && !isBusy();
    canvas.toggleAttribute("data-on", isShown && !isAtEnd);
  }

  function mark(stage: number) {
    if (stage === marked) return;
    marked = stage;
    onStage(stage);
  }

  /* --------------------------------------------------- going to a stage */

  function go(
    stage: number,
    {
      ms = clamp(Math.abs(stage - place) * 500, 180, 1400),
      runs = true,
      onEnd,
    }: { ms?: number; runs?: boolean; onEnd?: () => void } = {},
  ) {
    loop = null;
    target = stage;
    mark(nearestStage(stage, count));
    const isLast = runs && stage === count;
    if (isLast) void loadLoop();
    const end = () => {
      onEnd?.();
      if (isLast) void runLoop();
    };
    if (isStill()) {
      move = null;
      place = stage;
      paint();
      end();
      return;
    }
    const time = isFull() ? ms : 180;
    move = { from: place, to: stage, ms: time, start: null, onEnd: end };
    wake();
  }

  const loadLoop = async () => {
    if (!loopFrames.length || !isFull()) return;
    await bring();
    await player?.load(loopFrames);
  };

  /** The finished piece runs once, when its pictures are not late (AC-I7). */
  async function runLoop() {
    if (!loopFrames.length || !isFull()) return;
    const from = performance.now();
    await loadLoop();
    const isLate = performance.now() - from > 1200;
    const isResting = place === count && !isBusy() && target === count;
    const isLoaded = loopFrames.every((frame) => player?.has(frame));
    if (isLate || !isResting || !isSeen || !isLoaded || signal.aborted) return;
    loop = { step: 0, next: null };
    wake();
  }

  /* ----------------------------------------------------------- playing */

  function halt() {
    if (!playing) return;
    playing = 0;
    onPlaying(false);
  }
  const settle = () => go(nearestStage(place, count), { runs: false });
  const reached = (stage: number, ms: number) =>
    new Promise<void>((done) => go(stage, { ms, onEnd: done }));

  async function play() {
    if (playing) {
      halt();
      settle();
      return;
    }
    isTouched = true;
    const id = (playing = performance.now());
    const isOn = () => playing === id && !signal.aborted;
    onPlaying(true);
    onRest(null);
    if (stacked.matches) scrollToStage(1);
    await bring(true);
    if (!isOn()) return;
    await reached(0, clamp(place * 170, 250, 850));
    await wait(isStill() ? 700 : 380);
    for (let stage = 1; stage <= count && isOn(); stage++) {
      if (stacked.matches) scrollToStage(stage);
      await reached(stage, 820);
      if (!isOn()) return;
      onRest(stage);
      if (stage < count) await wait(pause);
    }
    if (isOn()) halt();
  }

  /** The visitor's own hand: it stops what plays, and the film is wanted. */
  function touch() {
    halt();
    onRest(null);
    isTouched = true;
    void bring(true);
  }

  /* ---------- on a phone the list passes under the piece (AC-I8) ---------- */

  function readingLine() {
    const top = parseFloat(getComputedStyle(rig).top) || 0;
    const under = top + rig.offsetHeight;
    return under + (innerHeight - under) * 0.36;
  }
  function scrollToStage(stage: number) {
    const step = steps[stage - 1];
    if (!step) return;
    // The page's own scrolling does not choose a stage.
    clearTimeout(scrolls);
    scrolls = window.setTimeout(() => (scrolls = 0), 1100);
    scrollTo({
      top: scrollY + step.getBoundingClientRect().top - readingLine() + 40,
      behavior: isFull() ? "smooth" : "instant",
    });
  }
  function follow() {
    if (!stacked.matches || scrolls || playing || hand?.isHolding) return;
    // A slow or weak phone loads the frames only once a hand wants them.
    if (!isFull() && !isAsked) return;
    const line = readingLine();
    const read = steps.findLastIndex(
      (step) => step.getBoundingClientRect().top <= line,
    );
    // Before the first step is reached, the finished piece.
    const stage = read < 0 ? count : read + 1;
    if (stage === target) return;
    isTouched = true;
    void bring(true);
    go(stage, { runs: stage === count });
  }

  /* ------------------------------- the hand, on the track or on the piece */

  function hold(event: PointerEvent) {
    if (!hand) return;
    hand.isHolding = true;
    move = null;
    loop = null;
    root.toggleAttribute("data-held", true);
    try {
      (hand.isOnTrack ? track : scene).setPointerCapture(event.pointerId);
    } catch {
      // The finger is already gone.
    }
    wake();
  }
  function onDown(event: PointerEvent) {
    if (event.button !== 0 || hand) return;
    const isOnTrack = event.currentTarget === track;
    const box = made.getBoundingClientRect();
    width = box.width || 1;
    const spot = (x: number) =>
      (count * (page.dir === "rtl" ? box.right - x : x - box.left)) / width;
    const placeOf = (x: number) => placeAt(spot(x));
    const gap = Math.abs(trackAt(place) - spot(event.clientX)) * width;
    const isOnHandle = isOnTrack && gap / count < reach;
    if (isOnTrack) {
      touch();
      // A hand needs no focus ring; a key brings it back.
      track.toggleAttribute("data-hand", true);
      range?.focus({ preventScroll: true });
    }
    hand = {
      id: event.pointerId,
      x: event.clientX,
      startX: event.clientX,
      startY: event.clientY,
      offset: place - placeOf(event.clientX),
      isLoose: isOnTrack && !isOnHandle,
      isHolding: false,
      isOnTrack,
      placeOf,
    };
    if (isOnHandle) hold(event);
    if (event.pointerType === "mouse") event.preventDefault();
  }
  function onMove(event: PointerEvent) {
    if (hand?.id !== event.pointerId) return;
    hand.x = event.clientX;
    if (!hand.isHolding) {
      const across = Math.abs(event.clientX - hand.startX);
      const down = Math.abs(event.clientY - hand.startY);
      if (across < 5 || across < down) return;
      if (!hand.isOnTrack) {
        touch();
        hand.offset = place - hand.placeOf(event.clientX);
      }
      hold(event);
    }
    wake();
  }
  function onDrop(event: PointerEvent) {
    if (hand?.id !== event.pointerId) return;
    const { isHolding, isOnTrack, placeOf, startX } = hand;
    hand = null;
    root.toggleAttribute("data-held", false);
    if (isHolding) {
      const stage = nearestStage(place, count);
      go(stage, {
        ms: 120 + Math.abs(stage - place) * 420,
        onEnd: () => onRest(stage),
      });
    } else if (isOnTrack && event.type === "pointerup") {
      const stage = nearestStage(placeOf(startX), count);
      go(stage, { onEnd: () => onRest(stage) });
    }
  }
  function onOther(event: Event) {
    if (!playing) return;
    if ((event.target as Element | null)?.closest?.(".sv-play")) return;
    halt();
    clearTimeout(scrolls);
    scrolls = 0;
    settle();
  }

  /* ------------------------------------------------------- the pictures */

  const room = () =>
    film.themes.includes("light") && page.dataset.theme === "light"
      ? "light"
      : "dark";
  /** Loads the film once somebody wants it, or once the page is quiet. */
  function bring(isWanted = false): Promise<void> {
    if (isWanted) isAsked = true;
    if (!isAsked || !player) return Promise.resolve();
    const list = isFull() ? loadOrder(frames) : restFrames(frames);
    if (list.every((frame) => player?.has(frame))) return Promise.resolve();
    coming ??= player.load(list).finally(() => (coming = null));
    return coming;
  }
  function dress() {
    const next = `${room()}/${phone.matches ? "s/" : ""}`;
    if (next === dressed) return;
    dressed = next;
    player?.end();
    coming = null;
    loop = null;
    fade = null;
    const size = phone.matches ? 0.5 : 1;
    canvas.width = film.width * size;
    canvas.height = film.height * size;
    player = filmPlayer(canvas, `${film.folder}/${next}`, () => {
      if (!isBusy() && place !== count) paint();
    });
    void bring();
    paint();
  }

  /** One small sign, once: the handle gives a little and settles back. */
  function sign() {
    const isAway = scrollY > innerHeight * 0.6 || !isSeen;
    if (isTouched || !isFull() || isAway || signal.aborted) return;
    go(count - 0.45, {
      ms: 520,
      runs: false,
      onEnd: () => {
        if (!isTouched) go(count, { ms: 620, runs: false });
      },
    });
  }
  /** Only at `full`: `light` is also what a slow connection gets (AC-I16). */
  function whenQuiet() {
    const run = async () => {
      if (!isFull() || signal.aborted) return;
      await bring(true);
      setTimeout(sign, 500);
    };
    if ("requestIdleCallback" in window)
      requestIdleCallback(() => void run(), { timeout: 2000 });
    else setTimeout(() => void run(), 300);
  }

  const watch = new IntersectionObserver((entries) => {
    isSeen = entries.at(-1)?.isIntersecting ?? false;
    clearTimeout(leaving);
    if (isSeen) void bring();
    else {
      loop = null;
      leaving = window.setTimeout(() => player?.keep(restFrames(frames)), 4000);
    }
  });
  watch.observe(scene);
  const theme = new MutationObserver(dress);
  theme.observe(page, { attributeFilter: ["data-theme"] });

  for (const surface of [track, scene])
    surface.addEventListener("pointerdown", onDown, { signal });
  addEventListener("pointermove", onMove, { signal });
  addEventListener("pointerup", onDrop, { signal });
  addEventListener("pointercancel", onDrop, { signal });
  addEventListener("keydown", () => track.toggleAttribute("data-hand", false), {
    signal,
  });
  addEventListener("scroll", follow, { passive: true, signal });
  addEventListener("wheel", onOther, { passive: true, signal });
  addEventListener("touchstart", onOther, { passive: true, signal });
  addEventListener(
    "resize",
    () => {
      width = made.getBoundingClientRect().width || 1;
    },
    { signal },
  );
  phone.addEventListener("change", dress, { signal });

  dress();
  if (document.readyState === "complete") whenQuiet();
  else addEventListener("load", whenQuiet, { once: true, signal });

  return {
    press(stage) {
      touch();
      if (stacked.matches) scrollToStage(stage);
      go(stage, { onEnd: () => onRest(stage) });
    },
    pick(stage) {
      touch();
      go(stage);
    },
    play: () => void play(),
    stop() {
      ends.abort();
      watch.disconnect();
      theme.disconnect();
      cancelAnimationFrame(request);
      clearTimeout(scrolls);
      clearTimeout(leaving);
      player?.end();
      canvas.toggleAttribute("data-on", false);
    },
  };
}
