import type { Direction } from "@/lib/i18n/editions";

import { turnSheet } from "./pictures";

// Where everything on the stage stands (spec 0023.1, AC-W2 to AC-W4), as pure
// numbers. One number opens the page, one per layer brings that layer forward.
// Sizes are CSS pixels of the stage before any transform. `x` runs to the
// right in both languages: this is real 3D, so it has no logical sides.

/** The four layers from front to back. Every array of four below follows it. */
export const stageLayers = [
  "content",
  "design",
  "dashboard",
  "search",
] as const;
export type StageLayer = (typeof stageLayers)[number];

/** One number for each layer, in the order of `stageLayers`. */
export type PerLayer<T> = readonly [T, T, T, T];

export interface Size {
  width: number;
  height: number;
}

export interface Box extends Size {
  x: number;
  y: number;
}

/** The parts of the page that the brass wires tie together. */
export interface StageParts {
  headline: Box;
  intro: Box;
  picture: Box;
}

/** How far the stage is on its way. All between 0 and 1 but `tilt`. */
export interface StageState {
  /** 0 is the whole page, 1 is the page taken apart. */
  open: number;
  /** A small turn after the pointer, about -0.15 to 0.15. */
  tilt: number;
  /** How far each layer has come forward. */
  focus: PerLayer<number>;
}

/** Where the stage is going. */
export interface StageGoal {
  open: number;
  tilt: number;
  focus: StageLayer | null;
}

/** A brass bar that runs back through the layers. `x` and `y` are its middle. */
export interface Bar {
  x: number;
  y: number;
  z: number;
  length: number;
  opacity: number;
}

export interface StagePose {
  /** The page is whole: draw it with no transform, so its text stays sharp. */
  flat: boolean;
  /** `open`, eased. The stage's own CSS reads it as `--o`. */
  openness: number;
  rig: { x: number; y: number; scale: number; pitch: number; yaw: number };
  plates: PerLayer<{ x: number; z: number; opacity: number }>;
  /** The V in front of the design layer. Frame 0 is the front picture. */
  emblem: { yaw: number; pitch: number; push: number; frame: number };
  /** Through the corners: top left, top right, bottom left, bottom right. */
  rods: PerLayer<Bar>;
  /** From the headline, the introduction and the picture. */
  wires: readonly [Bar, Bar, Bar];
  floor: Box & { z: number; opacity: number };
}

/** Up to this width the stage uses its phone numbers. stage.css agrees. */
export const phoneStage = 760;

/** The height kept free under the page for the handle and the buttons. */
export const deckHeight = (width: number) => (width <= phoneStage ? 236 : 172);

const farthest = { yaw: 44, pitch: 11 };

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number, low: number, high: number) =>
  Math.min(high, Math.max(low, value));
const ease = (t: number) => t * t * (3 - 2 * t);
const overLayers = <T>(make: (index: number) => T): PerLayer<T> => [
  make(0),
  make(1),
  make(2),
  make(3),
];

export const restState: StageState = { open: 0, tilt: 0, focus: [0, 0, 0, 0] };
export const restGoal: StageGoal = { open: 0, tilt: 0, focus: null };

/** The square the V stands in, over the middle of the picture. */
export function emblemBox(picture: Box): Box {
  const side = Math.min(picture.width * 1.02, picture.height * 1.12);
  return {
    x: picture.x + (picture.width - side) / 2,
    y: picture.y + (picture.height - side) / 2,
    width: side,
    height: side,
  };
}

export function stagePose(
  { width, height }: Size,
  parts: StageParts,
  dir: Direction,
  { open, tilt, focus }: StageState,
): StagePose {
  const phone = width <= phoneStage;
  const deck = deckHeight(width);
  // The page opens toward its reading side, so one language is the other's
  // mirror picture.
  const side = dir === "rtl" ? 1 : -1;
  const openness = ease(clamp(open, 0, 1));
  const forward = Math.min(
    1,
    focus.reduce((sum, value) => sum + value, 0),
  );

  const widestGap = width * (phone ? 0.66 : 0.4);
  const gap = widestGap * openness;
  const layerZ = (index: number) => (1.5 - index) * gap;
  // The layer that comes forward stops where the whole page stood.
  const back = focus.reduce((sum, value, i) => sum + value * layerZ(i), 0);

  // Very low stages leave no room over the deck: 0.1 keeps the page in sight.
  const apart = Math.max(
    0.1,
    Math.min(
      phone ? 0.415 : 0.51,
      ((height - deck) / (height + 3 * widestGap * 0.2)) * 1.02,
    ),
  );
  const near = Math.max(
    0.1,
    Math.min((height - deck - (phone ? 40 : 84)) / height, phone ? 0.8 : 0.84),
  );
  const turned = clamp(
    mix(openness, 0.34 * openness, forward) + tilt * openness,
    0,
    1,
  );
  const yaw = farthest.yaw * turned;
  const pitch = farthest.pitch * turned;

  const unseen = 1 - forward;
  const pad = phone ? 15 : 26;
  const cut = 54 * openness;
  const rod = (x: number, y: number): Bar => ({
    x,
    y,
    z: -back,
    length: 3 * gap + 60 * openness,
    opacity: unseen,
  });
  const wire = (box: Box): Bar => ({
    x: dir === "rtl" ? box.x + box.width : box.x,
    y: box.y + box.height / 2,
    z: -back,
    length: 3 * gap,
    opacity: unseen,
  });
  const floor = { width: width * 1.7, height: 3 * widestGap + width * 0.8 };

  return {
    flat: open < 0.002,
    openness,
    rig: {
      x: phone ? -side * width * 0.025 * openness * unseen : 0,
      y: -(deck / 2 - 4) * openness,
      scale: mix(mix(1, apart, openness), near, forward * openness),
      pitch: -pitch,
      yaw: side * yaw,
    },
    plates: overLayers((index) => {
      // The layers in front of the chosen one slide out of its way.
      const aside = focus.reduce(
        (sum, value, j) => (index < j ? sum + value : sum),
        0,
      );
      return {
        x: side * width * 1.12 * aside * openness,
        z: layerZ(index) - back,
        opacity: clamp(1 - 0.9 * aside * openness, 0, 1),
      };
    }),
    // The V faces the visitor while the page turns behind it. Its pictures
    // show the turn, and the push keeps its near side out of the layer.
    emblem: {
      yaw: -side * yaw,
      pitch,
      push:
        (emblemBox(parts.picture).width / 2) * Math.sin((yaw * Math.PI) / 180) +
        6,
      frame: Math.round((yaw / farthest.yaw) * (turnSheet.frames - 1)),
    },
    // The cut corner is at the top, on the side where the lines end, so the
    // rod there moves in.
    rods: [
      rod(pad + (dir === "rtl" ? cut : 0), pad),
      rod(width - pad - (dir === "ltr" ? cut : 0), pad),
      rod(pad, height - pad),
      rod(width - pad, height - pad),
    ],
    wires: [wire(parts.headline), wire(parts.intro), wire(parts.picture)],
    floor: {
      ...floor,
      x: (width - floor.width) / 2,
      y: height - floor.height / 2,
      z: -back,
      opacity: 0.6 * openness * unseen,
    },
  };
}

/** Three decimals, and never `-0` or `1e-7`. */
const round = (value: number) => Number(value.toFixed(3)) + 0;
const px = (value: number) => `${round(value)}px`;
const deg = (value: number) => `${round(value)}deg`;

/** `above` is how much of the bar's thickness lies over its `y`. */
const barStyle = (bar: Bar, above: number) => ({
  width: px(bar.length),
  opacity: round(bar.opacity),
  transform: `translate3d(${px(bar.x - bar.length / 2)}, ${px(bar.y - above)}, ${px(bar.z)}) rotateY(90deg)`,
});

/** Inline styles for each part, ready for `Object.assign(element.style, ...)`. */
export function stageStyles(pose: StagePose) {
  const { rig, plates, emblem, rods, wires, floor, flat } = pose;
  const size = Number(rig.scale.toFixed(5));
  return {
    rig: {
      transform: flat
        ? "none"
        : `translate3d(${px(rig.x)}, ${px(rig.y)}, 0) scale3d(${size}, ${size}, ${size}) rotateX(${deg(rig.pitch)}) rotateY(${deg(rig.yaw)})`,
    },
    plates: overLayers((index) => {
      const plate = plates[index as 0 | 1 | 2 | 3];
      return {
        transform: flat
          ? "none"
          : `translate3d(${px(plate.x)}, 0, ${px(plate.z)})`,
        opacity: flat ? 1 : round(plate.opacity),
      };
    }),
    emblem: {
      transform: flat
        ? "none"
        : `translateZ(4px) rotateY(${deg(emblem.yaw)}) rotateX(${deg(emblem.pitch)}) translateZ(${px(emblem.push)})`,
    },
    rods: overLayers((index) => barStyle(rods[index as 0 | 1 | 2 | 3], 4)),
    wires: wires.map((wire) => barStyle(wire, 0)),
    floor: {
      width: px(floor.width),
      height: px(floor.height),
      left: px(floor.x),
      top: px(floor.y),
      opacity: round(floor.opacity),
      transform: `translateZ(${px(floor.z)}) rotateX(90deg)`,
    },
  };
}

/** The turn sheet as a background: its size, and where one frame lies in it. */
export const turnSheetSize = `${turnSheet.columns * 100}% ${turnSheet.rows * 100}%`;
export function turnFramePosition(frame: number): string {
  const column = frame % turnSheet.columns;
  const row = Math.floor(frame / turnSheet.columns);
  const share = (at: number, of: number) => round((at / (of - 1)) * 100);
  return `${share(column, turnSheet.columns)}% ${share(row, turnSheet.rows)}%`;
}

const focusOf = (layer: StageLayer | null) =>
  overLayers((index) => (stageLayers[index] === layer ? 1 : 0));

/** The pointer moves the page only when it is well open. */
const tiltOf = (goal: StageGoal) => (goal.open > 0.6 ? goal.tilt : 0);

/** The goal reached at once, for visitors who asked for less motion. */
export const settledState = (goal: StageGoal): StageState => ({
  open: goal.open,
  tilt: 0,
  focus: focusOf(goal.focus),
});

/**
 * One drawn frame of the way to `goal`. `elapsed` is the time since the last
 * one in milliseconds, so slow and fast screens take equally long. `done` says
 * that everything has arrived and the loop can stop.
 */
export function stepStage(
  state: StageState,
  goal: StageGoal,
  elapsed: number,
): { state: StageState; done: boolean } {
  const frames = clamp(elapsed / 16.7, 0.5, 6);
  const go = (from: number, to: number, speed: number) =>
    Math.abs(to - from) < 0.0015
      ? to
      : from + (to - from) * (1 - (1 - speed) ** frames);
  const focus = focusOf(goal.focus);
  const tilt = tiltOf(goal);
  const next: StageState = {
    open: go(state.open, goal.open, 0.11),
    tilt: go(state.tilt, tilt, 0.08),
    focus: overLayers((index) => {
      const at = index as 0 | 1 | 2 | 3;
      return go(state.focus[at], focus[at], 0.1);
    }),
  };
  return {
    state: next,
    done:
      next.open === goal.open &&
      next.tilt === tilt &&
      next.focus.every((value, i) => value === focus[i]),
  };
}
