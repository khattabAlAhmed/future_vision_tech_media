import type { Box, Picture } from "../shared/pictures";
import {
  consolePictures,
  machinePictures,
  plateColors,
  plateFrames,
  platePictures,
  shutterPictures,
  stripPictures,
  type PlateColor,
  type PlateFrame,
} from "./pictures";
import { bayOrder, type PartName } from "./machine-state";

// Where everything on the machine stands, worked out from pictures.ts as CSS
// (spec 0023.5). machine.tsx puts it on the page. Most sizes are parts of the
// machine's width, so the machine keeps its form at any size.

/** The enamel of each part. The long part has a picture of its own. */
export const partColors: Readonly<
  Record<Exclude<PartName, "alerts">, PlateColor>
> = {
  book: "turquoise",
  people: "cream",
  stock: "amber",
  report: "ink",
  tasks: "coral",
  money: "teal",
};

/** Below this width the machine is the tall one. machine.css says the same. */
export const tallWindow = "(width < 80rem)";

interface Shape {
  size: "wide" | "tall";
  /** The dark line between a part and its bay. */
  side: number;
  /** The upper edge of a part, high enough for its name. */
  band: number;
  /** The round corners of a bay. */
  corner: number;
  /** The names that stand over the lock, in pixels. */
  names: number;
}

const shapes: readonly Shape[] = [
  { size: "wide", side: 0.0068, band: 0.0245, corner: 0.0146, names: 21 },
  { size: "tall", side: 0.0105, band: 0.055, corner: 0.026, names: 24 },
];

/** How far the key's bow stands out over the rim of the lock. */
const bow = 1.2;
/** The enamel at both ends of a plate that keeps its form, in pixels. */
const ends = 40;

/** A fraction as a percentage, or as a part of the machine's width. */
const hundred = (value: number) => Number((value * 100).toFixed(3));

const place = ([left, top, right, bottom]: Box) =>
  `inset-inline-start:${hundred(left)}%;top:${hundred(top)}%;` +
  `width:${hundred(right - left)}%;height:${hundred(bottom - top)}%`;

/** One picture for a CSS background or border, AVIF first. */
const imageSet = ({ avif, webp }: Picture) =>
  `image-set(url(${avif.src}) type("image/avif"),url(${webp.src}) type("image/webp"))`;

/**
 * A part in its bay. Its picture is cut in the plain enamel over the glass:
 * the upper edge is drawn as a border, which may be as high as a name needs,
 * and the rest stands under it. All sizes are parts of the machine's width.
 */
function partRules(
  selector: string,
  bay: Box,
  high: number,
  { width, height }: { width: number; height: number },
  { box, screen, name }: PlateFrame,
  { side, band }: Shape,
  isStrip: boolean,
): string[] {
  const [x0, y0, x1, y1] = box;
  const bayWidth = bay[2] - bay[0];
  const bayHeight = (bay[3] - bay[1]) * high;
  const form = ((y1 - y0) * height) / ((x1 - x0) * width);
  const room = bayHeight - side * 1.2;
  const w = isStrip
    ? bayWidth - side * 2
    : Math.min(bayWidth - side * 2, room / form);
  const h = isStrip ? room : w * form;
  /** One pixel of the picture, across and down. */
  const across = w / ((x1 - x0) * width);
  const at = (share: number) =>
    (name[1] + (name[3] - name[1]) * share) * height;
  const [cut, last] = [at(0.83), at(0.7)];
  const down = (h - band) / ((y1 - screen[1]) * height);
  const seam = band - (screen[1] * height - cut) * down;
  const [start, end] = [-x0 * width * across, (1 - x0) * width * across];
  const inner = (l: number, t: number, r: number, b: number) =>
    `left:${hundred(l / w)}%;top:${hundred(t / h)}%;` +
    `width:${hundred((r - l) / w)}%;height:${hundred((b - t) / h)}%`;
  const skinTop = seam - cut * down;
  return [
    `${selector}{${place([
      (1 - w / bayWidth) / 2,
      (1 - h / bayHeight) / 2,
      (1 + w / bayWidth) / 2,
      (1 + h / bayHeight) / 2,
    ])}}`,
    `${selector} .cs-skin{${inner(start, skinTop, end, skinTop + height * down)};` +
      `clip-path:inset(${hundred(cut / height)}% 0 0)}`,
    `${selector} .cs-rim{${inner(start, -y0 * height * across, end, seam + 0.0004)};` +
      `border-width:${hundred(last * across)}cqw ${hundred(ends * across)}cqw 0;` +
      `border-image-slice:${Math.round(last)} ${ends} ${Math.round(height - cut)} fill}`,
    `${selector} .cs-screen{${inner(
      (screen[0] - x0) * width * across,
      band,
      (screen[2] - x0) * width * across,
      h - (y1 - screen[3]) * height * down,
    )}}`,
    `${selector} .cs-bar{${inner(
      (name[0] - x0) * width * across,
      0.004,
      (name[2] - x0) * width * across,
      seam,
    )}}`,
  ];
}

/**
 * The lock is as large as the console allows under the names: the bow of the
 * key stands out over its rim, and still ends below them.
 */
function lockRules(high: number, names: number): string[] {
  const { lock, key } = consolePictures;
  const rim = lock.pivot[1] - lock.box[1];
  const form = key.avif.height / key.avif.width;
  const w = (rim * bow) / ((key.pivot[1] - key.box[1]) * form);
  return [
    `.cs-lock{--r:calc((${hundred(high)}cqw + ${2 - names}px)/${Number((1 + bow).toFixed(3))});` +
      `--lw:calc(var(--r)/${Number(rim.toFixed(4))});--cx:${lock.pivot[0]};` +
      `--low:${Number((1 - lock.pivot[1] - rim).toFixed(4))}}`,
    `.cs-key{width:${hundred(w)}%;left:${hundred(lock.pivot[0] - key.pivot[0] * w)}%;` +
      `top:${hundred(lock.pivot[1] - key.pivot[1] * w * form)}%;` +
      `transform-origin:${hundred(key.pivot[0])}% ${hundred(key.pivot[1])}%}`,
  ];
}

function shapeRules(shape: Shape): string {
  const { size, corner, names } = shape;
  const machine = machinePictures[size];
  const { width, height } = machine.avif;
  const high = height / width;
  const [first] = machine.bays;
  const plate = platePictures.ink[size].avif;
  const strip = stripPictures[size];
  return [
    `.cs-mach{aspect-ratio:${width}/${height};--feet:${hundred(1 - machine.box[3])}%}`,
    `.cs-con{${place(machine.console)}}`,
    ...lockRules((machine.console[3] - machine.console[1]) * high, names),
    `.cs-shut{border-radius:${hundred(corner)}cqw}`,
    ...[...machine.bays, machine.strip].map(
      (bay, i) => `.cs-bay[data-part=${bayOrder[i]}]{${place(bay)}}`,
    ),
    ...(first
      ? partRules(
          ".cs-part",
          first,
          high,
          plate,
          plateFrames.plate[size],
          shape,
          false,
        )
      : []),
    ...partRules(
      ".cs-part[data-color=strip]",
      machine.strip,
      high,
      strip.avif,
      plateFrames.strip[size],
      shape,
      true,
    ),
    ...plateColors.map(
      (color) =>
        `[data-color=${color}] .cs-rim{border-image-source:${imageSet(platePictures[color][size])}}`,
    ),
    `[data-color=strip] .cs-rim{border-image-source:${imageSet(strip)}}`,
  ].join("");
}

/** Every rule, for the wide machine and then for the tall one. */
export function machineRules(): string {
  const [wide, tall] = shapes.map(shapeRules);
  return (
    `@layer components{${wide}` +
    `.cs-slats{background-image:${imageSet(shutterPictures.slats)}}` +
    `@media ${tallWindow}{${tall}}}`
  );
}
