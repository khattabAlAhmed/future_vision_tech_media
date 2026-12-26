import type { CSSProperties } from "react";

import type { Picture, Point } from "../shared/pictures";
import { scalePictures, scaleRatios } from "./pictures";

// The merchant's balance (spec 0023.2, AC-S8): what was chosen, how far that
// tips the beam, what it says, and where the parts of the picture lie.

/** A ready made platform, and a custom store. */
export const sides = ["a", "b"] as const;
export type Side = (typeof sides)[number];

/** The reasons on each pan by their place in the list, in the order chosen. */
export type Choices = Readonly<Record<Side, readonly number[]>>;
export type Verdict = "none" | "even" | Side;

export type BalanceAction =
  | { type: "choose"; side: Side; reason: number; on: boolean }
  | { type: "empty" };

export const noChoices: Choices = { a: [], b: [] };

export function balanceReducer(
  choices: Choices,
  action: BalanceAction,
): Choices {
  if (action.type === "empty") return noChoices;
  const { side, reason, on } = action;
  const others = choices[side].filter((other) => other !== reason);
  return { ...choices, [side]: on ? [...others, reason] : others };
}

export function verdictOf({ a, b }: Choices): Verdict {
  if (a.length === b.length) return a.length === 0 ? "none" : "even";
  return a.length > b.length ? "a" : "b";
}

/** The first weights tip it most. The beam never reaches its stop. */
const lean = [0, 4.6, 7, 8.4, 9.2] as const;

/** How far the beam tips, in degrees, toward the side with more reasons. */
export function tiltOf({ a, b }: Choices): number {
  const more = a.length - b.length;
  return Math.sign(more) * (lean[Math.abs(more)] ?? 9.2);
}

/** The most the beam turns while it swings, in degrees. */
export const stop = 11;

/** Where the weights stand along the pan: three, and a fourth on top. */
const slots: readonly (readonly number[])[] = [
  [],
  [0.5],
  [0.28, 0.72],
  [0.08, 0.5, 0.92],
  [0.08, 0.5, 0.92, 0.5],
];

export const slotOf = (index: number, count: number): number =>
  slots[count]?.[index] ?? 0.5;

/** Which one stands on the other three. */
export const topSlot = 3;

type Place = Pick<CSSProperties, "left" | "top" | "width" | "height">;

export interface Geometry {
  /** The whole balance, with the width of the post's picture as 1. */
  width: number;
  height: number;
  /** From the pivot to where each pan hangs, the left one first. */
  arms: readonly [Point, Point];
  post: Place;
  beam: Place & { transformOrigin: string };
  pans: readonly [Place, Place];
  /** The left and the right of a pan's floor, and how far down it lies. */
  floor: readonly [number, number, number];
}

/** The parts put together from their own measurements (pictures.ts). */
export const geometry: Geometry = (() => {
  const { post, beam, pan } = scalePictures;
  const high = ({ avif }: Picture, width: number) =>
    (width * avif.height) / avif.width;
  const postHigh = high(post, 1);
  const beamHigh = high(beam, scaleRatios.beam);
  const panHigh = high(pan, scaleRatios.pan);

  const pivot: Point = [post.pivot[0], post.pivot[1] * postHigh];
  const beamAt: Point = [
    pivot[0] - beam.pivot[0] * scaleRatios.beam,
    pivot[1] - beam.pivot[1] * beamHigh,
  ];
  const hang = ([x, y]: Point): Point => [
    beamAt[0] + x * scaleRatios.beam,
    beamAt[1] + y * beamHigh,
  ];
  const hangs = [hang(beam.ends[0]), hang(beam.ends[1])] as const;
  const panAt = ([x, y]: Point): Point => [
    x - pan.hook[0] * scaleRatios.pan,
    y - pan.hook[1] * panHigh,
  ];
  const [first, last] = [panAt(hangs[0]), panAt(hangs[1])];

  // Room for the pans at both ends of the swing.
  const drop =
    Math.abs(hangs[1][0] - pivot[0]) * Math.sin((stop * Math.PI) / 180);
  const start = first[0] + pan.box[0] * scaleRatios.pan;
  const end = last[0] + pan.box[2] * scaleRatios.pan;
  const top = Math.min(
    post.box[1] * postHigh,
    hangs[0][1] - drop,
    beamAt[1] + beam.box[1] * beamHigh,
  );
  const bottom = Math.max(
    post.box[3] * postHigh,
    first[1] + pan.box[3] * panHigh + drop,
  );
  const [width, height] = [end - start, bottom - top];

  const share = (part: number, whole: number) =>
    `${((100 * part) / whole).toFixed(3)}%`;
  const place = ([x, y]: Point, wide: number, tall: number): Place => ({
    left: share(x - start, width),
    top: share(y - top, height),
    width: share(wide, width),
    height: share(tall, height),
  });
  const arm = ([x, y]: Point): Point => [x - pivot[0], y - pivot[1]];
  return {
    width,
    height,
    arms: [arm(hangs[0]), arm(hangs[1])],
    post: place([0, 0], 1, postHigh),
    beam: {
      ...place(beamAt, scaleRatios.beam, beamHigh),
      transformOrigin: `${beam.pivot[0] * 100}% ${beam.pivot[1] * 100}%`,
    },
    pans: [
      place(first, scaleRatios.pan, panHigh),
      place(last, scaleRatios.pan, panHigh),
    ],
    floor: pan.floor,
  };
})();

/** How far a pan moves when the beam turns, in the balance's own width. */
export function panShift([x, y]: Point, degrees: number): Point {
  const turn = (degrees * Math.PI) / 180;
  const [cos, sin] = [Math.cos(turn), Math.sin(turn)];
  return [
    (x * cos - y * sin - x) / geometry.width,
    (x * sin + y * cos - y) / geometry.width,
  ];
}
