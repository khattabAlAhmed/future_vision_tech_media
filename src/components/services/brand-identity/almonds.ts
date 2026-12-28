import type { Group } from "./glass";
import type { WindowName } from "./pictures";

// The invented brand of the page (spec 0023.6): the window, the mark and the
// pattern of the box are all made of one shape, the almond. Pure numbers, with
// y up. The SVG on the page and the prints in the room are drawn from them.

/** A colour of the identity, or the milk glass that never changes. */
export type Pane = Group | "milk";
export const panes = ["a", "b", "c", "milk"] as const satisfies readonly Pane[];

export interface Almond {
  x: number;
  y: number;
  /** Which way it points, in radians. */
  angle: number;
  /** Half of its length and half of its width. */
  length: number;
  width: number;
  pane: Pane;
}

const turn = Math.PI * 2;
const upright = Math.PI / 2;
const radians = (degrees: number) => (degrees * Math.PI) / 180;
const short = (value: number) => Number(value.toFixed(4));

type Outline = Omit<Almond, "pane">;

/** One almond as an SVG path: two arcs between its two points, with y down. */
export function almondPath({ x, y, angle, length, width }: Outline): string {
  const r = short((length * length + width * width) / (2 * width));
  const dx = Math.cos(angle) * length;
  const dy = Math.sin(angle) * length;
  const start = `${short(x - dx)} ${short(dy - y)}`;
  const end = `${short(x + dx)} ${short(-dy - y)}`;
  return `M${start}A${r} ${r} 0 0 1 ${end}A${r} ${r} 0 0 1 ${start}Z`;
}

/** Every pane of one colour as one path, so a drawing has four and not sixty. */
export const pathsOf = (almonds: readonly Almond[]) =>
  panes
    .map((pane) => ({
      pane,
      d: almonds
        .filter((almond) => almond.pane === pane)
        .map(almondPath)
        .join(""),
    }))
    .filter(({ d }) => d !== "");

const times = <T>(count: number, make: (i: number) => T): T[] =>
  Array.from({ length: count }, (_, i) => make(i));

const almond = (
  x: number,
  y: number,
  angle: number,
  length: number,
  width: number,
  pane: Pane,
): Almond => ({ x, y, angle, length, width, pane });

/** An almond that points away from a middle, `far` from it. */
const ray = (
  [x, y]: readonly [number, number],
  far: number,
  angle: number,
  length: number,
  width: number,
  pane: Pane,
) =>
  almond(
    x + Math.cos(angle) * far,
    y + Math.sin(angle) * far,
    angle,
    length,
    width,
    pane,
  );

const everyOther = (first: Pane, second: Pane) => (i: number) =>
  i % 2 ? second : first;

/* ------------------------------------------------------------- the marks */

/** Each mark in a circle of radius 1. */
export const marks: Readonly<Record<WindowName, readonly Almond[]>> = {
  flower: times(8, (i) =>
    ray(
      [0, 0],
      0.58,
      turn / 16 + (i * turn) / 8,
      0.42,
      0.165,
      i % 2 ? "b" : "a",
    ),
  ),
  branch: [
    almond(0, 0.36, upright, 0.62, 0.215, "a"),
    ...[-1, 1].flatMap((side) => [
      ray([0, -0.62], 0.92, radians(90 - side * 36), 0.54, 0.185, "b"),
      ray([0, -0.62], 0.74, radians(90 - side * 72), 0.42, 0.145, "a"),
    ]),
    almond(0, -0.68, upright, 0.24, 0.1, "c"),
  ],
  lattice: [
    ...[45, 135, 225, 315].map((degrees) => {
      const angle = radians(degrees);
      return almond(
        Math.cos(angle) * 0.655,
        Math.sin(angle) * 0.655,
        angle + upright,
        0.64,
        0.2,
        degrees % 180 === 45 ? "a" : "b",
      );
    }),
    almond(0, 0, upright, 0.4, 0.165, "c"),
  ],
};

const placed = (
  almonds: readonly Almond[],
  x: number,
  y: number,
  scale: number,
): Almond[] =>
  almonds.map((each) => ({
    ...each,
    x: x + each.x * scale,
    y: y + each.y * scale,
    length: each.length * scale,
    width: each.width * scale,
  }));

/* ----------------------------------------------------------- the windows */

/** The small panes along the arch. */
const rim = (count: number, paneAt: (i: number) => Pane) =>
  times(count, (i) => {
    const angle = (Math.PI * (i + 0.5)) / count;
    const length = ((Math.PI * 0.905) / count / 2) * 0.9;
    return almond(
      Math.cos(angle) * 0.905,
      Math.sin(angle) * 0.905,
      angle + upright,
      length,
      0.036,
      paneAt(i),
    );
  });

/** A real lattice is cut by its arch: only the rim stands outside this. */
export const latticeCut = 0.845;
export const isRim = ({ x, y }: Almond) => Math.hypot(x, y) > latticeCut;

function latticeWindow(): Almond[] {
  const step = 0.262;
  const at = (i: number, j: number) => [i * step, j * step + 0.045] as const;
  const bars = times(9, (i) => i - 4).flatMap((i) =>
    times(5, (j) => j).flatMap((j) => {
      const across = at(i + 0.5, j);
      const up = at(i, j + 0.5);
      return [
        almond(...across, 0, step * 0.47, step * 0.155, "b"),
        almond(...up, upright, step * 0.47, step * 0.155, "a"),
      ].filter(({ x, y }) => Math.hypot(x, y) < 0.83);
    }),
  );
  const knots = times(8, (i) => i - 4).flatMap((i) =>
    times(4, (j) =>
      almond(
        ...at(i + 0.5, j + 0.5),
        upright,
        step * 0.19,
        step * 0.095,
        (i + j) % 2 ? "c" : "milk",
      ),
    ).filter(({ x, y }) => Math.hypot(x, y) < 0.8),
  );
  return [...bars, ...knots, ...rim(21, everyOther("c", "a"))];
}

/** Each window: a half moon of radius 1 on a straight sill, at y = 0. */
export const windows: Readonly<Record<WindowName, readonly Almond[]>> = {
  flower: [
    ...placed(marks.flower, 0, 0.34, 0.275),
    ...times(11, (i) =>
      ray(
        [0, 0.08],
        0.675,
        radians(27 + 12.6 * i),
        0.11,
        0.05,
        i % 3 === 1 ? "c" : "milk",
      ),
    ),
    ...[-1, 1].flatMap((side) => [
      ...placed(marks.flower, side * 0.585, 0.165, 0.125),
      almond(side * 0.37, 0.1, 0, 0.075, 0.026, "c"),
    ]),
    ...rim(21, everyOther("a", "b")),
  ],
  branch: [
    ...times(9, (i) =>
      ray(
        [0, 0.045],
        0.475,
        (Math.PI * (i + 0.5)) / 9,
        0.262,
        0.069,
        i % 2 ? "b" : "a",
      ),
    ),
    ...times(8, (i) =>
      ray([0, 0.045], 0.7, (Math.PI * (i + 1)) / 9, 0.092, 0.036, "c"),
    ),
    ...times(5, (i) =>
      ray([0, 0.045], 0.13, (Math.PI * (i + 0.5)) / 5, 0.062, 0.024, "milk"),
    ),
    ...rim(18, everyOther("milk", "c")),
  ],
  lattice: latticeWindow(),
};

/* ----------------------------------------------- the pattern of the box */

const cornerLeaves: readonly Almond[] = [
  almond(0.42, 0, 0, 0.3, 0.11, "c"),
  almond(-0.42, 0, 0, 0.3, 0.11, "c"),
  almond(0, 0.42, upright, 0.3, 0.11, "c"),
  almond(0, -0.42, upright, 0.3, 0.11, "c"),
];

/** One tile of each pattern, 1 by 1. */
export const tiles: Readonly<Record<WindowName, readonly Almond[]>> = {
  flower: [
    ...placed(marks.flower, 0.5, 0.5, 0.36),
    ...[0, 1].flatMap((x) =>
      [0, 1].flatMap((y) => placed(cornerLeaves, x, y, 0.3)),
    ),
  ],
  branch: [
    ...placed(marks.branch, 0.25, 0.27, 0.235),
    ...placed(marks.branch, 0.75, 0.77, 0.235),
    ...placed(marks.branch, 0.75, -0.23, 0.235),
  ].filter(({ y }) => y > -0.1),
  lattice: [
    almond(0.5, 0, 0, 0.47, 0.14, "a"),
    almond(0, 0.5, upright, 0.47, 0.14, "b"),
    almond(0.5, 1, 0, 0.47, 0.14, "a"),
    almond(1, 0.5, upright, 0.47, 0.14, "b"),
    almond(0.5, 0.5, upright, 0.17, 0.085, "c"),
    almond(0.5, 0.5, 0, 0.17, 0.085, "c"),
  ],
};

/* ------------------------------------------------- finding a pane by hand */

/**
 * The colour of the pane nearest to a point of the window, and its middle.
 * `reach` is how far from a pane still counts as on it.
 */
export function paneAt(
  shape: WindowName,
  x: number,
  y: number,
  reach = 0.16,
): { group: Group; x: number; y: number } | null {
  let nearest = reach;
  let found: { group: Group; x: number; y: number } | null = null;
  for (const { pane, angle, length, width, ...middle } of windows[shape]) {
    if (pane === "milk") continue;
    const [dx, dy] = [x - middle.x, y - middle.y];
    const along = dx * Math.cos(angle) + dy * Math.sin(angle);
    const across = dy * Math.cos(angle) - dx * Math.sin(angle);
    const outside = Math.hypot(
      Math.max(0, Math.abs(along) - length),
      Math.max(0, Math.abs(across) - width),
    );
    // Inside two panes at once, the one whose middle is nearer wins.
    const far = outside + Math.hypot(dx, dy) * 0.02;
    if (far >= nearest) continue;
    nearest = far;
    found = { group: pane, ...middle };
  }
  return found;
}
