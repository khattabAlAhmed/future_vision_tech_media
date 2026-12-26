import { panShift, stop } from "./balance";
import type { Point } from "../shared/pictures";

// The balance as it swings (spec 0023.2, AC-S8). It turns on its own number by
// time and writes straight to the elements. At rest no frame is asked for.

/** How hard it is drawn to its place, and how fast the swing dies. */
const pull = 34;
const drag = 3.4;
/** A step of the sum, in seconds: small enough to stay calm. */
const tick = 0.008;
/** The push of a weight that lands, in degrees a second. */
const push = 13;

export interface Swing {
  /** Where the beam comes to rest, in degrees. */
  to: (goal: number, isStill: boolean) => void;
  /** A weight landed on the left pan (-1) or the right one (1). */
  hit: (side: -1 | 1) => void;
  pause: () => void;
  resume: () => void;
  stop: () => void;
}

/** One step of a damped spring: the angle and its speed. */
export function springStep(
  angle: number,
  speed: number,
  goal: number,
  seconds: number,
): readonly [number, number] {
  const next = speed + (-pull * (angle - goal) - drag * speed) * seconds;
  const at = angle + next * seconds;
  return [Math.min(Math.max(at, -stop), stop), next];
}

export function createSwing(
  balance: HTMLElement,
  arms: readonly [Point, Point],
): Swing {
  const beam = balance.querySelector<HTMLElement>(".os-beam");
  const pans = [...balance.querySelectorAll<HTMLElement>(".os-pan")];
  let [angle, speed, goal, frame, last] = [0, 0, 0, 0, 0];
  let isPaused = false;

  function pose() {
    if (beam) beam.style.transform = `rotate(${angle.toFixed(3)}deg)`;
    const width = balance.clientWidth;
    for (const [i, pan] of pans.entries()) {
      const arm = arms[i];
      if (!arm) continue;
      const [x, y] = panShift(arm, angle);
      pan.style.transform = `translate(${(x * width).toFixed(2)}px, ${(y * width).toFixed(2)}px)`;
    }
  }

  function step(now: number) {
    let left = Math.min(Math.max((now - last) / 1000, 0), 0.05);
    last = now;
    for (; left > 0; left -= tick)
      [angle, speed] = springStep(angle, speed, goal, Math.min(left, tick));
    const isDone = Math.abs(speed) < 0.03 && Math.abs(angle - goal) < 0.02;
    if (isDone) [angle, speed, frame] = [goal, 0, 0];
    pose();
    if (!isDone) frame = requestAnimationFrame(step);
  }

  function start() {
    if (frame || isPaused || (angle === goal && speed === 0)) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  }

  function halt() {
    cancelAnimationFrame(frame);
    frame = 0;
  }

  // The pans hang by the picture's size, so another size moves them.
  const sized = new ResizeObserver(pose);
  sized.observe(balance);

  return {
    to(next, isStill) {
      goal = next;
      if (!isStill) return start();
      halt();
      [angle, speed] = [goal, 0];
      pose();
    },
    hit(side) {
      speed += side * push;
      start();
    },
    pause() {
      isPaused = true;
      halt();
    },
    resume() {
      isPaused = false;
      start();
    },
    stop() {
      halt();
      sized.disconnect();
      [angle, speed, goal] = [0, 0, 0];
      pose();
    },
  };
}

/** Whatever carries a weight, and can be cut short. */
export interface Carry {
  /** Where the weight is now. */
  box: () => DOMRect;
  /** It is taken away without landing. */
  drop: () => void;
}

/**
 * Carries a copy of a weight through the air. The place it goes to swings, so
 * it is asked for on every frame.
 */
export function carry(
  layer: HTMLElement,
  piece: HTMLElement,
  from: DOMRect,
  to: () => DOMRect,
  onLand: () => void,
): Carry {
  const copy = piece.cloneNode(true) as HTMLElement;
  copy.removeAttribute("data-air");
  copy.removeAttribute("data-top");
  for (const image of copy.querySelectorAll("img")) image.decoding = "sync";
  layer.append(copy);
  const began = performance.now();
  const mix = (a: number, b: number, t: number) => a + (b - a) * t;
  let frame = 0;
  const step = (now: number) => {
    const t = Math.min(Math.max((now - began) / 560, 0), 1);
    const eased = t * t * (3 - 2 * t);
    const own = layer.getBoundingClientRect();
    const end = to();
    const high = Math.max(70, (from.top - end.top) * 0.25 + 70);
    const x = mix(from.left, end.left, eased) - own.left;
    const y =
      mix(from.top, end.top, t * t * 0.6 + t * 0.4) -
      high * 4 * t * (1 - t) -
      own.top;
    copy.style.setProperty("--ph", `${mix(from.height, end.height, eased)}px`);
    copy.style.transform = `translate(${x}px, ${y}px)`;
    if (t < 1) {
      frame = requestAnimationFrame(step);
      return;
    }
    copy.remove();
    onLand();
  };
  step(began);
  return {
    box: () => copy.getBoundingClientRect(),
    drop: () => {
      cancelAnimationFrame(frame);
      copy.remove();
    },
  };
}
