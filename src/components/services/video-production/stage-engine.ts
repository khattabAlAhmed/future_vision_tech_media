import { readLevel, subscribeMotion } from "@/components/motion/motion-store";

import {
  createFilm,
  graphicsOf,
  type Film,
  type FrameState,
} from "./film-engine";
import { frameOf, lookWidth, mixOf } from "./frame-state";
import { closeView, coverView, type View } from "./frame-view";
import { lightOf, steamAt, type Rgb } from "./light";
import { lenses, looksPicture, stagePictures, type LensName } from "./pictures";
import { createPlanLight } from "./plan-light";
import { clamp, ease, phoneScreen, watchAwake, whenQuiet } from "./screen";
import { firstShot, lookNames, type Shot } from "./shot-state";

// Keeps the picture, the plan and the four small looks in step with what the
// visitor chose (spec 0023.7, AC-V2 to AC-V6). The picture follows with a
// little weight. What moves is written straight to the canvases and to the
// lamp, and the loop stops when nothing changes and no steam is in view.

export interface Stage {
  /** Goes to a shot. `weight` is how slowly the lamp follows, in seconds. */
  aim: (shot: Shot, weight?: number) => void;
  /** Where the picture's lamp is now, on its way to the chosen place. */
  lampNow: () => number;
  /** Gets a lens ready before it is chosen. */
  warmUp: (lens: LensName) => void;
  /** Draws a kept shot on its small canvas, once the picture is there. */
  print: (target: HTMLCanvasElement, shot: Shot) => void;
  /** The shutter, over the frame. */
  flash: () => void;
  stop: () => void;
}

export interface StageEvents {
  /** The browser has graphics to give, or they are gone. */
  onGraphics: (hasGraphics: boolean) => void;
  /** A lens is on its way, or none is. */
  onWait: (lens: LensName | null) => void;
}

/** The most pixels across, and the most of them for each one of the page. */
const finest = { width: 1440, density: 1.5 } as const;
/** Milliseconds between two drawings of the steam, and of the small looks. */
const pause = { steam: 31, looks: 130 } as const;
/** A frame slower than this, in the middle of fourteen, is too slow. */
const slowFrame = 27;
/** How slowly each thing follows, in seconds. */
const weights = { lamp: 0.035, light: 0.06, look: 0.09 } as const;

const shapeOf = ({ width, height }: { width: number; height: number }) =>
  width / height;

export function startStage(
  root: HTMLElement,
  { onGraphics, onWait }: StageEvents,
): Stage | null {
  const monitor = root.querySelector<HTMLElement>(".vp-monitor");
  const canvas = monitor?.querySelector("canvas");
  const planCanvas = root.querySelector<HTMLCanvasElement>(".vp-plan canvas");
  if (!monitor || !canvas || !planCanvas) return null;
  const arms = [...root.querySelectorAll<HTMLElement>(".vp-arm")];
  const small = [
    ...root.querySelectorAll<HTMLCanvasElement>(".vp-look canvas"),
  ];
  const drawPlan = createPlanLight(planCanvas);
  const isPhone = matchMedia(phoneScreen).matches;
  // The live picture shows the same part of the roof as the still under it.
  const still = coverView(
    shapeOf(stagePictures[isPhone ? "phone" : "wide"].webp),
  );

  let goal: Shot = firstShot;
  /** What the picture shows now. */
  let now: FrameState = frameOf(goal);
  /** The share of the time of a lens change, before it is eased. */
  let turning = 1;
  let lampWeight: number = weights.lamp;
  let film: Film | null = null;
  let coming: Promise<void> | null = null;
  let isAwake = false;
  let isStopped = false;
  let wasBusy = false;
  let frame = 0;
  let last = 0;
  let painted = 0;
  let looksPainted = 0;
  /** A slow device gets fewer pixels, never a slow picture. */
  let scale = 1;
  let paces: number[] = [];

  /* ------------------------------------------------------------- drawing */

  const view = (): View => coverView(shapeOf(canvas), still);
  const paint = () => film?.draw(now, view());

  const fit = (): void => {
    const { width, height } = monitor.getBoundingClientRect();
    if (!width || !height) return;
    const density = Math.min(devicePixelRatio, finest.density) * scale;
    const across = Math.round(Math.min(width * density, finest.width));
    const down = Math.round((across * height) / width);
    if (canvas.width === across && canvas.height === down) return;
    canvas.width = across;
    canvas.height = down;
  };

  function paintLooks(): void {
    if (!film?.has(now.lens)) return;
    const { width, height } = looksPicture.webp;
    const close = closeView(
      lenses[now.lens].glass,
      lookWidth,
      width / looksPicture.cells / height,
    );
    small.forEach((target, i) => {
      const look = lookNames[i];
      if (look) film?.print(target, now, close, mixOf(look));
      target.dataset.on = "";
    });
    paint();
    looksPainted = performance.now();
  }

  function layPlan(): void {
    for (const arm of arms)
      arm.style.setProperty("--vp-deg", `${now.deg.toFixed(2)}deg`);
    drawPlan(now.deg, now.light);
  }

  /* ------------------------------------------------------------ movement */

  function watchPace(time: number): void {
    paces.push(time);
    if (paces.length < 14) return;
    const middle = [...paces].sort((a, b) => a - b)[7] ?? 0;
    paces = [];
    if (middle <= slowFrame || scale <= 0.55) return;
    scale *= 0.78;
    fit();
  }

  /** One step nearer to the goal. True while something is still on its way. */
  function follow(seconds: number): boolean {
    const isFull = readLevel() === "full";
    let isMoving = false;
    const near = (from: number, to: number, enough: number, weight: number) => {
      if (!isFull || Math.abs(to - from) < enough) return to;
      isMoving = true;
      return from + (to - from) * (1 - Math.exp(-seconds / weight));
    };
    const light = lightOf(goal.kelvin);
    const looks = mixOf(goal.look);
    const nearLight = (i: 0 | 1 | 2) =>
      near(now.light[i], light[i], 0.003, weights.light);
    const nearLook = (i: 0 | 1 | 2 | 3) =>
      near(now.looks[i], looks[i], 0.004, weights.look);
    const nextLight: Rgb = [nearLight(0), nearLight(1), nearLight(2)];
    now = {
      ...now,
      deg: near(now.deg, goal.deg, 0.05, lampWeight),
      light: nextLight,
      looks: [nearLook(0), nearLook(1), nearLook(2), nearLook(3)],
    };
    if (now.turn < 1) {
      const time = isFull ? 0.6 : 0.25;
      turning =
        readLevel() === "still" ? 1 : Math.min(1, turning + seconds / time);
      const turn = ease(turning);
      now = { ...now, turn, from: turn < 1 ? now.from : now.lens };
      isMoving ||= turn < 1;
    }
    return isMoving;
  }

  function step(time: number): void {
    const passed = time - last;
    const seconds = clamp(passed / 1000, 0.001, 0.05);
    last = time;
    frame = 0;
    const isBusy = follow(seconds);
    const isSteaming =
      isAwake &&
      film !== null &&
      readLevel() === "full" &&
      steamAt(now.deg) > 0.01;
    if (isSteaming) now = { ...now, time: now.time + seconds };
    if (isBusy || wasBusy) layPlan();
    if (isBusy) {
      now = { ...now, seed: now.seed + 1 };
      if (film) watchPace(passed);
      paint();
      if (time - looksPainted > pause.looks) paintLooks();
    } else if (wasBusy) paintLooks();
    else if (time - painted > pause.steam) {
      paint();
      painted = time;
    }
    wasBusy = isBusy;
    if (isBusy || isSteaming) frame = requestAnimationFrame(step);
  }

  function wake(): void {
    if (frame || isStopped) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
  /** Something else was chosen, so the last drawing must be a whole one. */
  function change(): void {
    wasBusy = true;
    wake();
  }

  /* ------------------------------------------------- the layers of a lens */

  /** The picture comes when the page is quiet, or at the first press. */
  const bring = (): Promise<void> => {
    coming ??= (async () => {
      film ??= createFilm(canvas, { isSmall: isPhone });
      if (!film) return onGraphics(false);
      const { lens } = goal;
      await film.load(lens);
      if (isStopped || !film) return;
      turning = 1;
      now = { ...now, from: lens, lens, turn: 1 };
      fit();
      paintLooks();
      canvas.dataset.on = "";
      if (goal.lens === lens) change();
      else void turnTo(goal.lens);
    })().catch(() => {
      // The still stays. The next press asks again.
      coming = null;
    });
    return coming;
  };

  async function turnTo(lens: LensName): Promise<void> {
    if (!film?.has(lens)) {
      onWait(lens);
      await bring();
      await film?.load(lens).catch(() => {});
      if (isStopped) return;
      if (goal.lens === lens) onWait(null);
    }
    if (!film?.has(lens)) return;
    if (goal.lens !== lens || now.lens === lens) return;
    // A change in the middle of another starts from what shows the most.
    const from = now.turn < 0.5 ? now.from : now.lens;
    turning = 0.0001;
    now = { ...now, from, lens, turn: turning };
    change();
  }

  /* ---------------------------------------------------- what the page tells */

  let callOff = () => {};
  const getReady = () => {
    callOff();
    if (isAwake && !coming && readLevel() === "full")
      callOff = whenQuiet(() => void bring());
  };
  const stopSeeing = watchAwake(monitor, (is) => {
    isAwake = is;
    getReady();
    if (is) wake();
  });
  const stopLevel = subscribeMotion(() => {
    getReady();
    change();
  });
  const stopAsking = whenQuiet(() => onGraphics(graphicsOf(canvas) !== null));
  const sizes = new ResizeObserver(() => {
    if (!film) return;
    fit();
    paint();
  });
  sizes.observe(monitor);

  const onLost = (event: Event) => {
    // Without this the browser never gives them back.
    event.preventDefault();
    film = null;
    coming = null;
    delete canvas.dataset.on;
    for (const each of small) delete each.dataset.on;
    onWait(null);
    onGraphics(false);
  };
  const onBack = () => {
    onGraphics(true);
    void bring();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onBack);

  layPlan();

  return {
    aim(shot, weight = weights.lamp) {
      const was = goal;
      goal = shot;
      lampWeight = weight;
      change();
      if (shot.lens === was.lens) void bring();
      else void turnTo(shot.lens);
    },
    lampNow: () => now.deg,
    warmUp(lens) {
      if (film?.has(now.lens)) film.load(lens).catch(() => {});
    },
    print(target, shot) {
      void bring().then(() => {
        const lens = film?.has(shot.lens) ? shot.lens : now.lens;
        film?.print(target, { ...now, ...frameOf({ ...shot, lens }) });
        paint();
      });
      if (readLevel() !== "full") return;
      target.animate(
        [
          { transform: "translateY(-150%) scale(1.5)", opacity: 0 },
          { opacity: 1, offset: 0.3 },
          { transform: "translateY(0) scale(1.02)", offset: 0.7 },
          { transform: "none" },
        ],
        {
          duration: 520,
          delay: 110,
          fill: "backwards",
          easing: "cubic-bezier(0.3, 0, 0.2, 1)",
        },
      );
    },
    flash() {
      if (readLevel() === "still") return;
      monitor
        .querySelector(".vp-flash")
        ?.animate(
          [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }],
          230,
        );
    },
    stop() {
      isStopped = true;
      cancelAnimationFrame(frame);
      callOff();
      stopSeeing();
      stopLevel();
      stopAsking();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onBack);
      film?.free();
      film = null;
      delete canvas.dataset.on;
      for (const each of small) delete each.dataset.on;
    },
  };
}
