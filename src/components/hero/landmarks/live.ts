// Runs the live scene (spec 0022): when to draw, the visitor's pointer, the
// labels, the theme, and giving the picture back when the device is slow. In
// the scene's own chunk, so only the full level downloads it. Nothing here
// touches React: labels and the cursor are moved by hand.

import type { Direction } from "@/lib/i18n/editions";

import { maxOrbit, type View } from "./camera";
import { firstScale, nextPace, startPace, type Pace } from "./governor";
import { clamp } from "./math";
import type { WorldName } from "./pieces";
import { leastWide, shiftFor, wideQuery } from "./pictures";
import { createScene, type Scene } from "./scene";

export interface LiveOptions {
  world: WorldName;
  dir: Direction;
  /** One label per place, in the world's order: the keyboard's buttons. */
  labels: () => readonly (HTMLElement | null)[];
  /** The first live frame is on the canvas, the same view as the picture. */
  onReady: () => void;
  /** The picture has to come back: no scene, a lost one, or a slow one. */
  onEnd: (reason: string) => void;
}

export interface Live {
  stop: () => void;
  setPaused: (isPaused: boolean) => void;
  setDive: (dive: number) => void;
  /** A place's own reaction. */
  wake: (index: number) => void;
  /** Shows one place's label, or none with -1 (the keyboard's focus). */
  point: (index: number) => void;
}

/** After this long without a visitor's hand, half the frames are enough. */
const restAfter = 4000;
/** More pixels than this on a side cost much and show little. */
const mostScale = 1.25;
/** How long the fade from the picture takes, as in landmark-hero.css. */
const fade = 320;
const tapReach = 7;

const themeDay = (): 0 | 1 =>
  document.documentElement.dataset.theme === "light" ? 1 : 0;

export function startLive(
  canvas: HTMLCanvasElement,
  { world, dir, labels, onReady, onEnd }: LiveOptions,
): Live | null {
  const wide = matchMedia(wideQuery);
  const box = () => ({
    width: canvas.clientWidth || 1,
    height: canvas.clientHeight || 1,
  });
  const viewOf = (): View => {
    const { width, height } = box();
    return wide.matches
      ? {
          shape: "wide",
          shift: shiftFor[dir],
          width,
          height,
          frame: Math.min(height, width / leastWide),
        }
      : { shape: "phone", shift: 0, width, height, frame: height };
  };
  const made = createScene(canvas, { world, day: themeDay(), view: viewOf() });
  if (!made) return null;
  const scene: Scene = made;
  const { gl, wish } = scene;

  const most = () => Math.min(window.devicePixelRatio || 1, mostScale);
  let pace: Pace = startPace(Math.min(1, most()), most());
  let isStopped = false;
  let isLive = false;
  let isPaused = false;
  /** Something was pressed while paused, so its reaction plays to the end. */
  let isAsked = false;
  let isOnScreen = true;
  let frame = 0;
  let last = 0;
  let isDirty = true;
  let lastHand = 0;
  /** Where the pointer is on the canvas, 0 to 1, or null when it is away. */
  let at: readonly [number, number] | null = null;
  let isOverScene = false;
  let press: { x: number; y: number; orbit: number } | null = null;
  let focused = -1;
  let tapped = -1;
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const later = (task: () => void, ms: number) => {
    const timer = setTimeout(() => {
      timers.delete(timer);
      if (!isStopped) task();
    }, ms);
    timers.add(timer);
  };

  const fit = () => {
    const { width, height } = box();
    scene.setView(
      viewOf(),
      Math.max(1, Math.round(width * pace.scale)),
      Math.max(1, Math.round(height * pace.scale)),
    );
  };

  // ------------------------------------------------------- pointer and labels

  const setCursor = (cursor: string) => {
    if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  };
  const showLabel = (shown: number) => {
    const { width, height } = box();
    labels().forEach((label, index) => {
      if (!label) return;
      const isShown = index === shown;
      if (label.hasAttribute("data-shown") !== isShown)
        label.toggleAttribute("data-shown", isShown);
      if (!isShown) return;
      const [x, y] = scene.labelAt(index);
      const left = clamp(
        x * width - label.offsetWidth / 2,
        8,
        Math.max(8, width - label.offsetWidth - 8),
      );
      const top = clamp(
        y * height - label.offsetHeight - 6,
        8,
        Math.max(8, height - label.offsetHeight - 8),
      );
      label.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
    });
  };
  /** What the pointer is over now: the camera moves, so each frame asks. */
  const look = () => {
    const under = at && wish.dive < 0.05 ? scene.pick(at[0], at[1]) : null;
    wish.lamp = under ? 1 : 0;
    if (under) wish.ground = under.ground;
    const isDragging = press !== null && Math.abs(wish.orbit) > 0.02;
    const place = under && isOverScene && !isDragging ? under.place : -1;
    wish.hover = focused >= 0 ? focused : place;
    wish.isOverV = Boolean(under?.isV && isOverScene);
    setCursor(place >= 0 || wish.isOverV ? "pointer" : "");
    const shown = focused >= 0 ? focused : place >= 0 ? place : tapped;
    showLabel(wish.dive < 0.05 ? shown : -1);
  };

  // ---------------------------------------------------------------- the loop

  /** Paused is still at once, except for what the visitor then asks for. */
  const isMoving = () =>
    !isPaused || scene.isTurning() || (isAsked && scene.isBusy());
  const canRun = () =>
    isLive &&
    !isStopped &&
    isOnScreen &&
    !document.hidden &&
    (isDirty || isMoving());
  const tick = (now: number) => {
    frame = 0;
    if (!canRun()) {
      last = 0;
      return;
    }
    frame = requestAnimationFrame(tick);
    const isResting =
      now - lastHand > restAfter && !scene.isBusy() && at === null;
    // Half the frames, unless the screen is already that slow.
    if (isResting && last && now - last < 24) return;
    const passed = last ? now - last : 1000 / 60;
    const isSteady = last > 0 && !isResting;
    last = now;
    look();
    if (isMoving()) scene.step(Math.min(passed / 1000, 0.05));
    scene.draw();
    isDirty = false;
    if (!isSteady) return;
    const next = nextPace(pace, passed);
    const isNewScale = next.scale !== pace.scale;
    pace = next;
    if (pace.over) end("slow");
    else if (isNewScale) {
      fit();
      canvas.dataset.scale = pace.scale.toFixed(2);
    }
  };
  const run = () => {
    if (!frame && canRun()) frame = requestAnimationFrame(tick);
  };
  /** Something changed: draw again, at full speed for a while. */
  const touch = (isHand = true) => {
    isDirty = true;
    if (isHand) lastHand = performance.now();
    run();
  };

  // --------------------------------------------------------------- listeners

  const listeners = new AbortController();
  const { signal } = listeners;
  const spot = (event: PointerEvent): readonly [number, number] => {
    const rect = canvas.getBoundingClientRect();
    return [
      (event.clientX - rect.left) / (rect.width || 1),
      (event.clientY - rect.top) / (rect.height || 1),
    ];
  };
  const move = (event: PointerEvent) => {
    const [x, y] = spot(event);
    const isInside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    // Away from the hero the scene owes the pointer nothing.
    if (!isInside && !at && !press) return;
    at = isInside ? [x, y] : null;
    isOverScene = event.target === canvas;
    wish.look = [clamp((x - 0.5) * 2, -1, 1), clamp((0.5 - y) * 2, -1, 1)];
    touch();
  };
  const leave = () => {
    at = null;
    touch();
  };
  window.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "touch" && !press) return;
      move(event);
      if (press)
        wish.orbit = clamp(
          press.orbit - ((event.clientX - press.x) / window.innerWidth) * 1.4,
          -maxOrbit,
          maxOrbit,
        );
    },
    { passive: true, signal },
  );
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (event.button !== 0) return;
      move(event);
      press = { x: event.clientX, y: event.clientY, orbit: wish.orbit };
    },
    { signal },
  );
  const release = (event: PointerEvent, isTap: boolean) => {
    if (!press) return;
    const far = Math.hypot(event.clientX - press.x, event.clientY - press.y);
    press = null;
    if (isTap && far < tapReach) {
      const [x, y] = spot(event);
      const { place, isV, ground } = scene.pick(x, y);
      isAsked = true;
      if (isV) scene.openWings();
      else if (place >= 0) scene.wake(place);
      else scene.wave(ground[0], ground[2]);
      if (event.pointerType === "touch" && place >= 0) {
        tapped = place;
        later(() => {
          tapped = -1;
          touch();
        }, 2400);
      }
    } else
      later(
        () => {
          if (!press) wish.orbit = 0;
          touch();
        },
        isTap ? 1600 : 0,
      );
    if (event.pointerType === "touch") later(leave, 900);
    touch();
  };
  window.addEventListener("pointerup", (event) => release(event, true), {
    signal,
  });
  // The browser took the swipe to scroll the page.
  window.addEventListener("pointercancel", (event) => release(event, false), {
    signal,
  });
  document.documentElement.addEventListener("pointerleave", leave, { signal });
  document.addEventListener("visibilitychange", () => run(), { signal });
  canvas.addEventListener(
    "webglcontextlost",
    (event) => {
      event.preventDefault();
      end("lost");
    },
    { signal },
  );
  wide.addEventListener("change", () => resize(), { signal });

  const onScreen = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? true;
    run();
  });
  onScreen.observe(canvas);
  const resize = () => {
    if (!isLive) return;
    fit();
    // A new size empties the canvas, so it is drawn before the next paint.
    scene.draw();
    touch(false);
  };
  const sizes = new ResizeObserver(resize);
  sizes.observe(canvas);
  const theme = new MutationObserver(() => {
    wish.day = themeDay();
    touch();
  });
  theme.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  const stop = () => {
    if (isStopped) return;
    isStopped = true;
    cancelAnimationFrame(frame);
    timers.forEach((timer) => clearTimeout(timer));
    listeners.abort();
    onScreen.disconnect();
    sizes.disconnect();
    theme.disconnect();
    setCursor("");
    scene.free();
  };
  function end(reason: string) {
    if (isStopped) return;
    stop();
    onEnd(reason);
  }

  // ----------------------------------------------------------- the hand over

  /** Waits for the chip to finish, without holding the page. */
  const finished = (then: () => void) => {
    const fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const ask = () => {
      const isDone =
        !fence || gl.clientWaitSync(fence, 0, 0) !== gl.TIMEOUT_EXPIRED;
      if (!isDone) return later(ask, 4);
      gl.deleteSync(fence);
      then();
    };
    later(ask, 4);
  };
  const takeOver = () => {
    if (isStopped) return;
    // The picture shows the way in from the front only.
    if (wish.dive > 0.01 || document.hidden) return later(takeOver, 200);
    wish.day = themeDay();
    fit();
    scene.draw();
    canvas.dataset.scale = pace.scale.toFixed(2);
    isLive = true;
    lastHand = performance.now();
    onReady();
    run();
    // The one moment of its own: the wings, and a wave of light.
    later(() => {
      if (!isPaused) scene.openWings();
      touch();
    }, fade);
  };
  /** A few frames nobody sees say how sharp the first ones may be. */
  const warmUp = () => {
    fit();
    scene.draw();
    finished(() => {
      const from = performance.now();
      const rounds = 4;
      for (let i = 0; i < rounds; i++) scene.draw();
      finished(() => {
        const each = (performance.now() - from) / rounds;
        pace = startPace(firstScale(each, pace.scale, most()), most());
        takeOver();
      });
    });
  };
  const waitForShaders = () => {
    const status = scene.status();
    if (status === "building") later(waitForShaders, 50);
    else if (status === "failed") end("shader");
    else warmUp();
  };
  later(waitForShaders, 0);

  return {
    stop,
    setPaused: (next) => {
      isPaused = next;
      isAsked = false;
      touch();
    },
    setDive: (dive) => {
      wish.dive = dive;
      touch();
    },
    wake: (index) => {
      isAsked = true;
      scene.wake(index);
      touch();
    },
    point: (index) => {
      focused = index;
      touch();
    },
  };
}
