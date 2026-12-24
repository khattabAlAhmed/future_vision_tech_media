import type { XY } from "./draw";

// Reads an icon's path data back as shapes, for the tests: its outline as
// points, and how thin its thinnest part and its narrowest gap are. For the
// tests only, never for a page.

const COMMAND = /([MLHVCQAZ])([^A-Za-z]*)/g;

/** Every closed outline in the path, curves as short straight steps. */
export function outlines(d: string): XY[][] {
  if (/[^MLHVCQAZ\d\s.,-]/.test(d)) {
    throw new Error(`Only absolute path commands, please: ${d}`);
  }
  const shapes: XY[][] = [];
  let points: XY[] = [];
  let at: XY = [0, 0];
  const go = (to: XY) => {
    points.push(to);
    at = to;
  };
  for (const [, command, rest = ""] of d.matchAll(COMMAND)) {
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const group = (size: number) =>
      Array.from({ length: v.length / size }, (_, i) =>
        v.slice(i * size, i * size + size),
      );
    if (command === "M") points = [];
    if (command === "M" || command === "L") {
      for (const [x = 0, y = 0] of group(2)) go([x, y]);
    } else if (command === "H") {
      for (const x of v) go([x, at[1]]);
    } else if (command === "V") {
      for (const y of v) go([at[0], y]);
    } else if (command === "C" || command === "Q") {
      for (const c of group(command === "C" ? 6 : 4)) {
        const [x0, y0] = at;
        const [x1 = 0, y1 = 0, a = 0, b = 0, x3 = a, y3 = b] = c;
        const cubic = c.length === 6;
        for (let i = 1; i <= 24; i++) {
          const t = i / 24;
          const s = 1 - t;
          const mix = (p0: number, p1: number, p2: number, p3: number) =>
            cubic
              ? s ** 3 * p0 +
                3 * s * s * t * p1 +
                3 * s * t * t * p2 +
                t ** 3 * p3
              : s * s * p0 + 2 * s * t * p1 + t * t * p2;
          go([mix(x0, x1, a, x3), mix(y0, y1, b, y3)]);
        }
      }
    } else if (command === "A") {
      for (const [r0 = 0, ry = 0, , large, sweep, x = 0, y = 0] of group(7)) {
        if (r0 !== ry) throw new Error("Only round arcs, please.");
        const from = at;
        const [dx, dy] = [x - from[0], y - from[1]];
        const half = Math.hypot(dx, dy) / 2;
        const r = Math.max(r0, half);
        const rise = Math.sqrt(r * r - half * half);
        const sign = large === sweep ? -1 : 1;
        const cx = (from[0] + x) / 2 + (sign * rise * -dy) / (2 * half);
        const cy = (from[1] + y) / 2 + (sign * rise * dx) / (2 * half);
        const a1 = Math.atan2(from[1] - cy, from[0] - cx);
        let turn = Math.atan2(y - cy, x - cx) - a1;
        if (sweep && turn <= 0) turn += 2 * Math.PI;
        if (!sweep && turn >= 0) turn -= 2 * Math.PI;
        for (let i = 1; i <= 32; i++) {
          const a = a1 + (turn * i) / 32;
          go([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
        }
      }
    } else {
      shapes.push(points);
      at = points[0] ?? at;
    }
  }
  return shapes;
}

/** Samples per unit, and the empty margin kept round the grid. */
const FINE = 10;
const MARGIN = 2;
const SIDE = (24 + 2 * MARGIN) * FINE;

export type Raster = Uint8Array;

/** The path filled on a fine board, by the even odd rule the icons use. */
export function raster(d: string): Raster {
  const board = new Uint8Array(SIDE * SIDE);
  const edges = outlines(d).flatMap((points) =>
    points.map((a, i): [XY, XY] => [a, points[(i + 1) % points.length] ?? a]),
  );
  for (let row = 0; row < SIDE; row++) {
    const y = (row + 0.5) / FINE - MARGIN;
    const crossings = edges
      .filter(([a, b]) => a[1] > y !== b[1] > y)
      .map(([a, b]) => a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]))
      .sort((a, b) => a - b);
    for (let i = 0; i + 1 < crossings.length; i += 2) {
      const from = Math.ceil(((crossings[i] ?? 0) + MARGIN) * FINE - 0.5);
      const to = Math.floor(((crossings[i + 1] ?? 0) + MARGIN) * FINE - 0.5);
      for (let col = from; col <= to; col++) board[row * SIDE + col] = 1;
    }
  }
  return board;
}

export const join = (...boards: Raster[]): Raster =>
  new Uint8Array(SIDE * SIDE).map((_, i) => (boards.some((b) => b[i]) ? 1 : 0));

/** The distance in units from every sample to the nearest one `is` holds for. */
function distances(is: (index: number) => boolean): Float64Array {
  const far = 1e9;
  const grid = new Float64Array(SIDE * SIDE);
  for (let i = 0; i < grid.length; i++) grid[i] = is(i) ? 0 : far;
  // One line at a time: the nearest point is the lowest of many parabolas.
  const f = new Float64Array(SIDE);
  const hull = new Int32Array(SIDE);
  const starts = new Float64Array(SIDE);
  const value = (i: number) => f[i] ?? far;
  const pass = (start: number, step: number) => {
    for (let i = 0; i < SIDE; i++) f[i] = grid[start + i * step] ?? far;
    let top = -1;
    for (let q = 0; q < SIDE; q++) {
      let from = -Infinity;
      while (top >= 0) {
        const p = hull[top] ?? 0;
        from = (value(q) + q * q - value(p) - p * p) / (2 * (q - p));
        if (from > (starts[top] ?? 0)) break;
        top--;
        from = -Infinity;
      }
      top++;
      hull[top] = q;
      starts[top] = from;
    }
    let k = 0;
    for (let q = 0; q < SIDE; q++) {
      while (k < top && (starts[k + 1] ?? 0) < q) k++;
      const p = hull[k] ?? 0;
      grid[start + q * step] = (q - p) ** 2 + value(p);
    }
  };
  for (let i = 0; i < SIDE; i++) pass(i, SIDE);
  for (let i = 0; i < SIDE; i++) pass(i * SIDE, 1);
  return grid.map((d) => Math.sqrt(d) / FINE);
}

export interface ThinRun {
  run: number;
  /** Where it is worst, on the 24 grid. */
  at: XY;
}

const place = (i: number): XY => [
  (i % SIDE) / FINE - MARGIN,
  Math.floor(i / SIDE) / FINE - MARGIN,
];

/**
 * How far the shape runs on where a round tool as wide as `width` no longer
 * fits: 0 for a thick block, a little at a sharp corner, a lot along a thin
 * strip. Read on the ground instead of the shape, it finds narrow gaps.
 */
export function thinRun(board: Raster, width: number, of: 0 | 1 = 1): ThinRun {
  const r = width / 2 - 1 / FINE;
  const inside = (i: number) => board[i] === of;
  const toEdge = distances((i) => !inside(i));
  const toCore = distances((i) => (toEdge[i] ?? 0) >= r);
  let worst: ThinRun = { run: 0, at: [0, 0] };
  for (let i = 0; i < board.length; i++) {
    const run = inside(i) ? (toCore[i] ?? 0) - r : 0;
    if (run > worst.run) worst = { run, at: place(i) };
  }
  return worst;
}

/** The clear width between two shapes; 0 where they touch or overlap. */
export function clearance(a: Raster, b: Raster): number {
  const toA = distances((i) => a[i] === 1);
  let least = Infinity;
  for (let i = 0; i < b.length; i++) {
    if (b[i]) least = Math.min(least, toA[i] ?? 0);
  }
  return Math.max(least - 1 / FINE, 0);
}

/** How much of two outlines is shared: 1 for the same shape, 0 for none. */
export function likeness(a: Raster, b: Raster): number {
  let both = 0;
  let either = 0;
  for (let i = 0; i < a.length; i++) {
    if (a[i] || b[i]) either++;
    if (a[i] && b[i]) both++;
  }
  return both / either;
}

export function bounds(d: string) {
  const points = outlines(d).flat();
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}
