import { readLevel, subscribeMotion } from "@/components/motion/motion-store";

import type { HouseLight, Part } from "./house-engine";
import {
  cueLamp,
  flameOf,
  monthCues,
  newLamps,
  slide,
  stepLamps,
  type Cue,
  type Flame,
  type Rgb,
  type Way,
} from "./lamps";
import { lights } from "./pictures";
import { dayCount, kinds, type Month, type Post } from "./plan";
import { clamp, isPhone, phoneScreen, watchAwake } from "./screen";
import { postOn } from "./month-state";

// One house on the page (spec 0023.8, AC-H4 and AC-H8): the canvas over its
// still picture, its thirty lamps, and the plain lights that stand in for them
// where the browser gives no graphics. It draws only while something changes
// and somebody can see it.

export interface Theatre {
  /** Shows a whole month. */
  month: (month: Month, way: Way, strength?: (post: Post) => number) => void;
  /** One window takes another light, or none, after a while. */
  one: (day: number, post: Post | null, after?: number) => void;
  /** The light goes into the hand. */
  lift: (day: number) => void;
  dim: (share: (day: number) => number) => void;
  /** The window under the pointer burns a little stronger. */
  raise: (day: number | null) => void;
  /** These windows swell once and settle: they are the ones that are meant. */
  swell: (days: readonly number[]) => void;
  /** Asks for the live picture, when it is not there yet. */
  bring: () => void;
  /** Stops drawing while the big window moves in front of the house. */
  hold: (isHeld: boolean) => void;
  stop: () => void;
}

/** A frame slower than this, in the middle of fourteen, is too slow. */
const slowFrame = 27;
const finest = 1.5;

export function openTheatre(
  scene: HTMLElement,
  {
    dusk: evening,
    isMirrored,
    onLive,
    onAwake,
  }: {
    dusk: Rgb;
    /** Arabic: day 1 stands at the right. */
    isMirrored: boolean;
    /** The live picture is there, or it cannot come. */
    onLive?: (isLive: boolean) => void;
    onAwake?: (isAwake: boolean) => void;
  },
): Theatre {
  const canvas = scene.querySelector("canvas")!;
  const house = scene.querySelector<HTMLElement>(".sm-house")!;
  const windows = [...house.children];
  const lamps = newLamps();
  const dusk = evening.map((part) => ({ now: part, to: part }));
  let flames: (Flame | null)[] = lamps.map(() => null);
  let light: HouseLight | null = null;
  let coming: Promise<void> | null = null;
  let isAwake = false;
  let isHeld = false;
  let isStopped = false;
  let frame = 0;
  let last = 0;
  let seed = 0;
  /** A weak device gets a smaller picture, never a slow one. */
  let scale = 1;
  let paces: number[] = [];

  /* ------------------------------------------------------------- drawing */

  /** Which part of the house's picture the canvas shows. */
  function part(): Part {
    const { offsetWidth: across, offsetHeight: down } = house;
    const left = house.offsetLeft / across;
    const top = -house.offsetTop / down;
    const width = scene.clientWidth / across;
    const height = scene.clientHeight / down;
    return isMirrored
      ? [left + 1, top, -width, height]
      : [-left, top, width, height];
  }
  function fit(): void {
    const density = Math.min(devicePixelRatio, finest) * scale;
    const width = Math.round(scene.clientWidth * density);
    const height = Math.round(scene.clientHeight * density);
    if (canvas.width === width && canvas.height === height) return;
    canvas.width = width;
    canvas.height = height;
  }
  function paint(): void {
    const [r, g, b] = dusk.map(({ now }) => now);
    light?.draw(part(), lamps, [r!, g!, b!], seed);
  }
  function watchPace(passed: number): void {
    paces.push(passed);
    if (paces.length < 14) return;
    const middle = paces.sort((a, b) => a - b)[7] ?? 0;
    paces = [];
    if (middle <= slowFrame || scale <= 0.55) return;
    scale *= 0.78;
    fit();
  }
  function step(time: number): void {
    frame = 0;
    if (!light || !isAwake || isHeld) return;
    const passed = time - last;
    const seconds = clamp(passed / 1000, 0.001, 0.05);
    last = time;
    const isAtOnce = readLevel() !== "full";
    const isTurning = dusk
      .map((value) => slide(value, seconds, 0.2, isAtOnce))
      .includes(true);
    const isBusy =
      stepLamps(lamps, performance.now(), seconds, isAtOnce) || isTurning;
    seed++;
    paint();
    if (!isBusy) return;
    watchPace(passed);
    frame = requestAnimationFrame(step);
  }
  function wake(): void {
    if (!light) return lightPlainly();
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  /** Without graphics the same lights lie over the dark picture as shapes. */
  function lightPlainly(): void {
    if (scene.dataset.plain === undefined) return;
    windows.forEach((each, i) => {
      const glow = each.querySelector<HTMLElement>(".sm-glow");
      const flame = flames[i];
      if (!glow) return;
      const share = flame ? flame.strength * (lamps[i]?.dim.to ?? 1) : 0;
      glow.style.opacity = String(Math.min(1, share));
      if (!flame) return;
      glow.style.setProperty("--sm-c", `rgb(${lights[flame.kind].color})`);
      glow.style.setProperty("--sm-n", String(kinds.indexOf(flame.kind)));
      glow.style.setProperty("--sm-thumb", String(flame.thumb));
    });
  }

  /* --------------------------------------------------- the live picture */

  function lose(): void {
    light = null;
    coming = null;
    delete canvas.dataset.on;
    scene.dataset.plain = "";
    lightPlainly();
    onLive?.(false);
  }
  function bring(): void {
    coming ??= import("./house-engine")
      .then(({ lightHouse }) =>
        lightHouse(canvas, isPhone() ? "phone" : "wide"),
      )
      .then((lit) => {
        if (isStopped) return lit?.free();
        if (!lit) throw new Error("This browser has no graphics to give");
        light = lit;
        delete scene.dataset.plain;
        onLive?.(true);
        fit();
        stepLamps(lamps, performance.now(), 0, readLevel() !== "full");
        paint();
        canvas.dataset.on = "";
        wake();
      })
      .catch(() => {
        if (!isStopped) lose();
      });
  }
  /** Another screen needs the other set of pictures. */
  function change(): void {
    if (!light) return;
    light.free();
    light = null;
    coming = null;
    bring();
  }

  const onLost = (event: Event) => {
    // Without this the browser never gives them back.
    event.preventDefault();
    lose();
  };
  const phone = matchMedia(phoneScreen);
  const stopSeeing = watchAwake(scene, (is) => {
    isAwake = is;
    onAwake?.(is);
    if (is) wake();
  });
  const stopLevel = subscribeMotion(wake);
  const sizes = new ResizeObserver(() => {
    if (!light) return;
    fit();
    paint();
  });
  sizes.observe(scene);
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", bring);
  phone.addEventListener("change", change);

  /* ------------------------------------------------------- what is told */

  const cue = (day: number, cues: readonly Cue[]) => {
    const lamp = lamps[day - 1];
    if (lamp) cueLamp(lamp, cues, performance.now());
  };
  const quick = () => (readLevel() === "still" ? 0 : 160);

  return {
    month(month, way, strength) {
      const next = Array.from({ length: dayCount }, (_, i) => {
        const post = postOn(month, i + 1);
        return post && flameOf(post, strength?.(post));
      });
      const cues = monthCues(flames, next, way, readLevel());
      flames = next;
      cues.forEach((each, i) => cue(i + 1, each));
      wake();
    },
    one(day, post, after = 0) {
      const flame = post && flameOf(post);
      const isFull = readLevel() === "full";
      flames[day - 1] = flame;
      cue(day, [
        flame
          ? {
              after,
              lasts: isFull ? 360 : quick(),
              flickers: isFull,
              to: flame.strength,
              flame,
            }
          : { after, lasts: quick(), to: 0 },
      ]);
      wake();
    },
    lift(day) {
      flames[day - 1] = null;
      cue(day, [{ lasts: 120, to: 0 }]);
      wake();
    },
    dim(share) {
      lamps.forEach(({ dim }, i) => (dim.to = share(i + 1)));
      wake();
    },
    raise(day) {
      lamps.forEach(({ raise }, i) => (raise.to = i + 1 === day ? 1.3 : 1));
      wake();
    },
    swell(days) {
      if (readLevel() !== "full" || !light) return;
      for (const day of days) {
        const flame = flames[day - 1];
        if (flame)
          cue(day, [
            { lasts: 280, to: flame.strength * 1.3 + 0.3, flame },
            { after: 300, lasts: 760, to: flame.strength },
          ]);
      }
      wake();
    },
    bring,
    hold(is) {
      isHeld = is;
      if (!is) wake();
    },
    stop() {
      isStopped = true;
      cancelAnimationFrame(frame);
      stopSeeing();
      stopLevel();
      sizes.disconnect();
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", bring);
      phone.removeEventListener("change", change);
      light?.free();
      delete canvas.dataset.on;
      delete scene.dataset.plain;
    },
  };
}
