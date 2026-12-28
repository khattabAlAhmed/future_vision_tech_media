import { almondPath } from "./almonds";

// The invented name in both alphabets (spec 0023.6, AC-B7), from one circle,
// one stem and one tail. They are centre lines, so the thickness of the stroke
// is free. The baseline is at y = 0 and down is positive, as in SVG.

/** How thick the strokes may be, and what they start with. */
export const thickness = { min: 0.16, max: 0.34, start: 0.26 } as const;
/** The thickness of the finished sign, card and box. */
export const printThickness = 0.27;

/** The circle that both words share: its radius, and its middle over the line. */
export const circle = { r: 0.5, y: -0.5 } as const;
/** The top of the lam and of the l, before half of the stroke. */
const tall = 2.1;

/** A drawn name, with its left edge at `left`. */
export interface DrawnName {
  stroke: number;
  /** The lines to stroke, as one path. */
  lines: string;
  /** The dots to fill, or an empty path. */
  dots: string;
  left: number;
  width: number;
  /** The middle of every circle. */
  circles: readonly number[];
  /** The one that is laid over the other word's: the waw, and the first a. */
  shared: number;
  /** The middle of the tall stroke, and where it stands. */
  tallAt: number;
  tallFrom: number;
  tallTo: number;
}

const short = (value: number) => Number(value.toFixed(3));
const ring = (x: number) =>
  `M${short(x - 0.5)} -.5A.5 .5 0 1 1 ${short(x + 0.5)} -.5A.5 .5 0 1 1 ${short(x - 0.5)} -.5Z`;
const tail = (x: number, top: number) =>
  `M${short(x)} ${short(-top)}V.12A.6 .6 0 0 1 ${short(x - 0.6)} .72H${short(x - 0.72)}`;

/** Teh marbuta, zay, waw and lam, from the left. */
export function arabicName(stroke: number): DrawnName {
  const half = stroke / 2;
  const zay = 1 + 0.2 + stroke + 0.06;
  const waw = zay + 0.2 + stroke + 0.5;
  const lam = waw + 0.5 + 0.74;
  const top = short(-tall - half);
  const dot = (x: number, y: number) =>
    almondPath({
      x,
      y: y + stroke * 0.3,
      angle: Math.PI / 2,
      length: 0.17 + stroke * 0.16,
      width: 0.06 + stroke * 0.28,
    });
  const apart = 0.13 + stroke * 0.4;
  return {
    stroke,
    lines: [
      ring(0.5),
      tail(zay, 0.62),
      ring(waw),
      tail(waw + 0.5, 0.5),
      `M${short(waw + 0.5)} 0H${short(lam)}V${top}`,
    ].join(""),
    dots: [dot(0.5 - apart, 1.34), dot(0.5 + apart, 1.34), dot(zay, 0.98)].join(
      "",
    ),
    left: short(-half),
    width: short(lam + stroke),
    circles: [0.5, short(waw)],
    shared: waw,
    tallAt: short(lam),
    tallFrom: 0,
    tallTo: top,
  };
}

/** l, a, w, z, a. */
export function latinName(stroke: number): DrawnName {
  const half = short(stroke / 2);
  const gap = 0.2 + stroke;
  const top = short(-tall - half);
  const low = short(-1 - half);
  const stem = (x: number) => `M${short(x + 0.5)} ${half}V${low}`;
  const bowl = (x: number) => `A.37 .37 0 0 0 ${short(x + 0.74)} -.37V${low}`;
  const first = gap + 0.5;
  const w = first + 0.5 + gap;
  const z = w + 1.48 + gap * 0.72;
  const last = z + 0.86 + gap * 0.62 + 0.5;
  return {
    stroke,
    lines: [
      `M0 ${half}V${top}`,
      ring(first),
      stem(first),
      `M${short(w)} ${low}V-.37${bowl(w)}M${short(w + 0.74)} -.37${bowl(w + 0.74)}`,
      `M${short(z)} -1H${short(z + 0.74)}L${short(z + 0.06)} 0H${short(z + 0.86)}`,
      ring(last),
      stem(last),
    ].join(""),
    dots: "",
    left: -half,
    width: short(last + 0.5 + stroke),
    circles: [short(first), short(last)],
    shared: first,
    tallAt: 0,
    tallFrom: half,
    tallTo: top,
  };
}

export const nameIn = { ar: arabicName, en: latinName } as const;
/** The same names as text, for who does not see the drawing. */
export const nameText = { ar: "لوزة", en: "lawza" } as const;
