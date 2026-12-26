import { readLevel } from "@/components/motion/motion-store";

import type { Point } from "../shared/pictures";
import {
  isAtRest,
  jointsOf,
  nearest,
  poseFor,
  restingPlace,
  standing,
  swing,
  type Motion,
  type Pose,
  type Spot,
  type Stance,
} from "./lamp";
import {
  fromEnd,
  measureView,
  roomIn,
  wishFor,
  type Box,
  type LampPartName,
  type View,
} from "./lamp-view";
import { paperNames, type PaperName } from "./showroom";

// Moves the lamp over the desk (spec 0023.4, AC-A5). The four parts, their
// shadows, the pool of light and the dark around it are written straight on
// their elements, in one loop that stops when the lamp is still.

export interface LampEngine {
  /** Goes to a paper, or to one of its lines. */
  read: (paper: PaperName, line?: number) => void;
  /** Measures the desk again and stays where it was going. */
  fit: () => void;
  /** Is at once where it was going. */
  settle: () => void;
  /** Below the full level it goes out and comes on in its new place. */
  off: () => void;
  on: () => void;
  /** Swings in and lights up. */
  enter: () => void;
  /** Taken by hand, until it is let go. */
  grab: (event: PointerEvent, onLetGo: () => void) => void;
  boxOf: (paper: PaperName) => Box | null;
  stop: () => void;
}

const partNames = ["base", "arm", "forearm", "head"] as const;

/** How far each part's shadow falls: the higher the part, the further. */
const falls: Record<LampPartName, Point> = {
  base: [5, 9],
  arm: [16, 24],
  forearm: [18, 27],
  head: [13, 20],
};

/** The shade beyond the light: deep teal, so paper stays paper. */
const shade = "0,27,31";

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

/** One round picture of the light, stretched: warm inside, dark outside. */
function paintDim(dim: HTMLCanvasElement, { desk, width, ...view }: View) {
  const size = Math.ceil(2.1 * Math.max(width, desk.height + desk.y));
  Object.assign(dim.style, {
    width: `${size}px`,
    height: `${size}px`,
    margin: `${-size / 2}px 0 0 ${-size / 2}px`,
  });
  const pen = dim.getContext("2d");
  if (!pen) return;
  const middle = dim.width / 2;
  const unit = dim.width / size;
  const inner = view.isSmall ? 92 : view.scale * 1.12;
  const outer = view.isSmall ? 270 : view.scale * 3.1;
  const light = pen.createRadialGradient(
    middle,
    middle,
    0,
    middle,
    middle,
    middle,
  );
  const stops: [number, string][] = [
    [0, "255,190,105,.13"],
    [inner * 0.55, "255,186,100,.075"],
    [inner, "110,96,60,.03"],
    [inner * 0.7 + outer * 0.3, `${shade},.08`],
    [inner * 0.35 + outer * 0.65, `${shade},.2`],
    [outer, `${shade},.27`],
    // On a phone the desk is one part of a long page, so the dark ends.
    [size / 2, `${shade},${view.isSmall ? 0 : 0.27}`],
  ];
  for (const [far, color] of stops)
    light.addColorStop(clamp((far * unit) / middle, 0, 1), `rgba(${color})`);
  pen.clearRect(0, 0, dim.width, dim.height);
  pen.fillStyle = light;
  pen.fillRect(0, 0, dim.width, dim.height);
}

export function createLamp(stage: HTMLElement): LampEngine | null {
  const find = <T extends HTMLElement>(name: string) =>
    stage.querySelector<T>(`.aa-${name}`);
  const dim = find<HTMLCanvasElement>("dim");
  const lights = {
    dim,
    warm: find("warm"),
    night: find("night"),
    halo: find("halo"),
    glow: find("glow"),
  };
  const bodies = [find("lamp"), find("shade")];
  const parts = partNames.flatMap((name) => {
    const part = find(`lamp-${name}`);
    const cast = find(`cast-${name}`);
    return part && cast ? [{ name, part, cast }] : [];
  });
  const sheets = paperNames.flatMap((name) => {
    const sheet = stage.querySelector<HTMLElement>(`[data-paper="${name}"]`);
    return sheet ? [{ name, sheet }] : [];
  });
  const first = measureView(stage);
  if (!dim || !first) return null;

  let view = first;
  let goal: Pose = [0, 0, 0, 0, 0];
  let motion: Motion = standing(goal);
  let target: { paper: PaperName; line?: number } | null = null;
  let known = new Map<string, Stance>();
  let isLit = false;
  let isHeld = false;
  let frame = 0;
  let last = 0;
  let timer = 0;
  let hand: AbortController | null = null;

  const isAway = (paper: PaperName) =>
    sheets.some(
      ({ name, sheet }) => name === paper && sheet.hasAttribute("data-away"),
    );

  /* --------------------------------------------------------- the drawing */

  const dress = () => {
    for (const { name, part, cast } of parts) {
      const { width, height, pivot, cap } = view.sizes[name];
      for (const { style } of [part, cast]) {
        Object.assign(style, {
          width: `${width}px`,
          height: `${height}px`,
          transformOrigin: `${pivot.x}px ${pivot.y}px`,
        });
        if (name === "arm" || name === "forearm")
          style.borderWidth = `0 ${cap}px`;
      }
    }
    paintDim(dim, view);
  };

  const draw = () => {
    const { pose } = motion;
    const { base } = view.rig;
    const { elbow, neck, eye } = jointsOf(view.rig, pose);
    const at: Record<LampPartName, [Spot, number]> = {
      base: [base, 0],
      arm: [base, pose[0]],
      forearm: [elbow, pose[1]],
      head: [neck, pose[2]],
    };
    for (const { name, part, cast } of parts) {
      const [joint, angle] = at[name];
      const { pivot, tilt } = view.sizes[name];
      const x = joint.x - pivot.x;
      const y = joint.y - pivot.y;
      const [right, down] = falls[name];
      const turned = `rotate(${(angle - tilt).toFixed(5)}rad)`;
      part.style.transform = `translate(${x.toFixed(2)}px,${y.toFixed(2)}px) ${turned}`;
      cast.style.transform = `translate(${(x + right).toFixed(2)}px,${(y + down).toFixed(2)}px) ${turned}`;
    }
    const pool = { x: eye.x + pose[3], y: eye.y + pose[4] };
    const place = `translate(${pool.x.toFixed(1)}px,${pool.y.toFixed(1)}px)`;
    dim.style.transform = place;
    if (lights.warm) lights.warm.style.transform = place;
    // The paper under the light lifts a little.
    for (const { name, sheet } of sheets) {
      const box = view.papers[name]?.box;
      const isNear =
        isLit &&
        !view.isSmall &&
        box !== undefined &&
        Math.abs(pool.x - box.x - box.width / 2) < box.width * 0.55 &&
        Math.abs(pool.y - box.y - box.height / 2) < box.height * 0.55;
      sheet.toggleAttribute("data-near", isNear);
    }
  };

  /** The lamp's own light, and the dark where it is not. */
  const light = (isOn: boolean, ms: number) => {
    for (const [name, element] of Object.entries(lights)) {
      if (!element) continue;
      const [bright, dark] = name === "night" ? ["0", "0.36"] : ["1", "0"];
      element.style.transition = ms ? `opacity ${ms}ms` : "none";
      element.style.opacity = isOn ? bright : dark;
    }
  };
  const show = (isShown: boolean, ms: number) => {
    for (const body of bodies) {
      if (!body) continue;
      body.style.transition = ms ? `opacity ${ms}ms` : "none";
      body.style.opacity = isShown ? "" : "0";
    }
  };

  /* -------------------------------------------------------- the movement */

  const step = (now: number) => {
    const seconds = clamp((now - last) / 1000, 0, 0.05);
    last = now;
    motion = swing(motion, goal, seconds, isHeld);
    if (!isHeld && isAtRest(motion, goal)) {
      motion = standing(goal);
      frame = 0;
      return draw();
    }
    draw();
    frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (frame) return;
    last = performance.now();
    frame = requestAnimationFrame(step);
  };
  const settle = () => {
    hand?.abort();
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    frame = 0;
    motion = standing(goal);
    if (!isLit) return;
    light(true, 0);
    draw();
  };
  const aim = (stance: Stance) => {
    goal = nearest(poseFor(view.rig, stance), isLit ? goal : motion.pose);
    if (isLit && readLevel() === "full") return wake();
    motion = standing(goal);
    draw();
  };

  /** Where the lamp rests for a paper, looked for once. */
  const stanceFor = (paper: PaperName, line?: number): Stance => {
    const gone = paperNames.filter(isAway);
    const key = [paper, line, gone].join();
    const found =
      known.get(key) ??
      restingPlace(
        view.rig,
        wishFor(view, paper, line, gone.includes(paper)),
        roomIn(view, paper, isAway),
      );
    known.set(key, found);
    return found;
  };

  const read = (paper: PaperName, line?: number) => {
    target = { paper, line };
    aim(stanceFor(paper, line));
  };

  dress();

  return {
    read,
    settle,
    fit: () => {
      const next = measureView(stage);
      if (!next) return;
      view = next;
      known = new Map();
      dress();
      if (!target) return;
      const { paper, line } = target;
      const isMoving = frame !== 0;
      goal = nearest(poseFor(view.rig, stanceFor(paper, line)), goal);
      if (!isMoving) motion = standing(goal);
      draw();
    },
    off: () => {
      show(false, 160);
      light(false, 160);
    },
    on: () => {
      const ms = isLit && readLevel() !== "still" ? 200 : 0;
      isLit = true;
      stage.toggleAttribute("data-ready", true);
      show(true, ms);
      light(true, ms);
      draw();
    },
    enter: () => {
      const { desk } = view;
      const from = poseFor(view.rig, {
        eye: {
          x: fromEnd(view, desk.width * 0.2),
          y: desk.y + desk.height * 0.42,
        },
        at: {
          x: fromEnd(view, desk.width * 0.26),
          y: desk.y + desk.height * 0.66,
        },
      });
      motion = standing(nearest(from, goal));
      light(false, 0);
      isLit = true;
      stage.toggleAttribute("data-ready", true);
      draw();
      timer = window.setTimeout(() => {
        light(true, 240);
        lights.glow?.animate({ opacity: [0, 0.8, 0.35, 1] }, 260);
        wake();
      }, 260);
    },
    grab: (event, onLetGo) => {
      settle();
      const origin = stage.getBoundingClientRect();
      const { eye } = jointsOf(view.rig, motion.pose);
      const from = {
        x: eye.x - (event.clientX - origin.left),
        y: eye.y - (event.clientY - origin.top),
      };
      const control = new AbortController();
      const { signal } = control;
      if (event.target instanceof Element)
        event.target.setPointerCapture(event.pointerId);
      hand = control;
      isHeld = true;
      signal.addEventListener("abort", () => {
        isHeld = false;
        hand = null;
      });
      const move = ({ clientX, clientY }: PointerEvent) => {
        const { left, top } = stage.getBoundingClientRect();
        const { desk, rig, scale } = view;
        const to = {
          x: clamp(
            clientX - left + from.x,
            desk.x + 10,
            desk.x + desk.width - 10,
          ),
          y: clamp(clientY - top + from.y, desk.y, desk.y + desk.height + 10),
        };
        const look =
          Math.atan2(to.y - rig.base.y, to.x - rig.base.x) - rig.bend * 0.55;
        aim({
          eye: to,
          at: {
            x: to.x + Math.cos(look) * scale * 0.55,
            y: to.y + Math.sin(look) * scale * 0.55,
          },
        });
        wake();
      };
      const drop = () => {
        control.abort();
        onLetGo();
      };
      addEventListener("pointermove", move, { signal });
      addEventListener("pointerup", drop, { signal });
      addEventListener("pointercancel", drop, { signal });
    },
    boxOf: (paper) => view.papers[paper]?.box ?? null,
    stop: () => {
      settle();
      isLit = false;
      stage.removeAttribute("data-ready");
      for (const { sheet } of sheets) sheet.removeAttribute("data-near");
    },
  };
}
