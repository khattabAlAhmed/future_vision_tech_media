import { lights } from "./pictures.ts";
import { columns, dayCount, thumbOf, type Kind, type Post } from "./plan.ts";

// The thirty lamps of the house over time (spec 0023.8, AC-H2 and AC-H4).
// Pure: a moment goes in, and how bright each lamp burns comes out. Free of
// React and of `@/`, because scripts/art/social-stills.mjs uses it too.

export type Rgb = readonly [number, number, number];

const lightOf = (kind: Kind): Rgb => {
  const { color, strength } = lights[kind];
  const part = (level: number) => (level / 255) ** 2.2 * strength;
  return [part(color[0]), part(color[1]), part(color[2])];
};

/** The light of each kind as it is added up: linear, in its strength. */
export const kindLight: Readonly<Record<Kind, Rgb>> = {
  product: lightOf("product"),
  making: lightOf("making"),
  useful: lightOf("useful"),
  event: lightOf("event"),
};

/** What burns in a window: a post, and how strongly. */
export interface Flame {
  kind: Kind;
  /** The place of its small picture in the row of thumbs. */
  thumb: number;
  strength: number;
}

export const flameOf = (post: Post, strength = 1): Flame => ({
  kind: post.kind,
  thumb: thumbOf(post.picture),
  strength,
});

/** One thing a lamp does. Times in milliseconds. */
export interface Cue {
  after?: number;
  lasts: number;
  to: number;
  /** Takes the light and the picture of this one when it begins. */
  flame?: Flame;
  flickers?: boolean;
}

/**
 * How bright the house itself is: at dusk on the stage, and late in the
 * evening in the report, where it is only a blue shape behind its lights.
 */
export const dusks = {
  stage: [1, 1, 1],
  report: [0.2, 0.36, 0.66],
} as const satisfies Record<string, Rgb>;

export type Way = "swift" | "night" | "dawn";
export type Pace = "full" | "light" | "still";

/**
 * What each lamp does when a whole month comes on. `night`: the house goes
 * dark from the top floor down, takes a breath, and lights the new month in
 * the order of its days. `dawn`: the same from a dark house.
 */
export function monthCues(
  from: readonly (Flame | null)[],
  to: readonly (Flame | null)[],
  way: Way,
  pace: Pace,
): Cue[][] {
  let order = -1;
  return to.map((flame, window) => {
    if (flame) order++;
    const lit = flame && { to: flame.strength, flame };
    const end = lit ?? { to: 0 };
    if (pace === "still") return [{ lasts: 0, ...end }];
    if (way === "swift")
      return [{ lasts: pace === "full" ? 700 : 250, ...end }];
    if (pace === "light") {
      const isDawn = way === "dawn";
      return [
        { lasts: from[window] ? 130 : 0, to: 0 },
        ...(lit
          ? [{ after: isDawn ? 0 : 140, lasts: isDawn ? 600 : 180, ...lit }]
          : []),
      ];
    }
    const floor = Math.floor(window / columns);
    const after = way === "dawn" ? 60 + order * 74 : 590 + order * 41;
    return [
      ...(way === "night" && from[window]
        ? [{ after: floor * 60, lasts: 150, to: 0 }]
        : []),
      ...(lit ? [{ after, lasts: 340, flickers: true, ...lit }] : []),
    ];
  });
}

/** A real lamp does not simply appear: it catches, falls back, and burns. */
function flicker(share: number, window: number): number {
  const first = 0.55 + ((window * 7) % 5) * 0.08;
  const back = 0.15 + ((window * 3) % 4) * 0.07;
  if (share < 0.14) return (share / 0.14) * first;
  if (share < 0.3) return first + (back - first) * ((share - 0.14) / 0.16);
  if (share < 0.42) return back + (0.9 - back) * ((share - 0.3) / 0.12);
  if (share < 0.55) return 0.9 - 0.22 * ((share - 0.42) / 0.13);
  return 0.68 + 0.32 * (1 - ((1 - share) / 0.45) ** 2);
}

interface Task extends Cue {
  start: number;
  /** How bright the lamp was when this began. */
  from?: number;
}

/** A value on its way to another. */
interface Slide {
  now: number;
  to: number;
}

export interface Lamp {
  rgb: Rgb;
  /** The small picture in the window, or -1 for none. */
  thumb: number;
  /** How bright it is now, with everything taken together. */
  glow: number;
  burn: number;
  tasks: Task[];
  /** Down when another kind is chosen, up under the pointer. */
  dim: Slide;
  raise: Slide;
}

export const newLamps = (): Lamp[] =>
  Array.from({ length: dayCount }, () => ({
    rgb: [0, 0, 0],
    thumb: -1,
    glow: 0,
    burn: 0,
    tasks: [],
    dim: { now: 1, to: 1 },
    raise: { now: 1, to: 1 },
  }));

/** Gives a lamp new work in the place of what it was doing. */
export function cueLamp(lamp: Lamp, cues: readonly Cue[], now: number): void {
  lamp.tasks = cues.map((cue) => ({ ...cue, start: now + (cue.after ?? 0) }));
}

/** One step of a slide. True while it is not there yet. */
export function slide(
  value: Slide,
  seconds: number,
  weight: number,
  isAtOnce: boolean,
): boolean {
  const left = value.to - value.now;
  if (isAtOnce || Math.abs(left) < 0.004) {
    value.now = value.to;
    return false;
  }
  value.now += left * (1 - Math.exp(-seconds / weight));
  return true;
}

/** Brings the lamps to this moment. True while one of them still changes. */
export function stepLamps(
  lamps: readonly Lamp[],
  now: number,
  seconds: number,
  isAtOnce: boolean,
): boolean {
  let isBusy = false;
  lamps.forEach((lamp, window) => {
    for (
      let task = lamp.tasks[0];
      task && now >= task.start;
      task = lamp.tasks[0]
    ) {
      if (task.from === undefined) {
        task.from = lamp.burn;
        if (task.flame) {
          lamp.rgb = kindLight[task.flame.kind];
          lamp.thumb = task.flame.thumb;
        }
      }
      const { from, to, lasts, flickers } = task;
      const share = lasts ? Math.min(1, (now - task.start) / lasts) : 1;
      if (share < 1) {
        lamp.burn = flickers
          ? to * flicker(share, window)
          : from + (to - from) * share * (2 - share);
        break;
      }
      lamp.burn = to;
      lamp.tasks.shift();
    }
    const isDimming = slide(lamp.dim, seconds, 0.11, isAtOnce);
    const isRaising = slide(lamp.raise, seconds, 0.07, isAtOnce);
    isBusy ||= lamp.tasks.length > 0 || isDimming || isRaising;
    lamp.glow = lamp.burn * lamp.dim.now * lamp.raise.now;
  });
  return isBusy;
}
