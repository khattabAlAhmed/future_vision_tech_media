import { edge, meet, segmentAngle } from "@/components/brand/art/geometry";
import type { ArtPoint } from "@/components/brand/art/kit";

// The two facet pattern tiles (spec 0020.2, AC-S9), as SVG text. A 240 by
// 240 tile (ten cells of the 24 grid) whose shapes stay inside it, so it
// repeats with no seam. The files in public/art/ are file snapshots of
// these strings: `npx vitest run -u src/lib/brand` rewrites them.

export const TILE = 240;
const CELL = 24;

const n = (value: number) => String(Math.round(value * 10) / 10);
const pts = (points: readonly ArtPoint[]) =>
  points.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");

/** A downward wedge like the V's point: flat top, sides at edges e and a. */
function wedge([x, y]: ArtPoint, width: number): ArtPoint[] {
  const tl: ArtPoint = [x, y];
  const tr: ArtPoint = [x + width, y];
  return [tl, tr, meet(tl, edge.e, tr, edge.a)];
}

/** Trim (Built, drawn): facet outlines on grid nodes, in a half drop. */
export function trimTile(): string {
  const spots: [number, number, number][] = [
    [1, 1, 3],
    [6, 1, 2],
    [3, 5, 2],
    [7, 6, 2],
    [1, 8, 2],
    [5, 8, 3],
  ];
  const wedges = spots
    .map(([cx, cy, w]) => {
      const points = wedge([cx * CELL, cy * CELL], w * CELL);
      const apex = points[2] ?? [0, 0];
      return `<polygon points="${pts(points)}"/><path d="M${n(apex[0])} ${n(cy * CELL)}V${n(apex[1])}"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}" fill="none" stroke="#000" stroke-width="1.5">${wedges}</svg>`;
}

/** The glass tones, fixed in the file (an SVG file cannot read CSS). */
const tone = { turquoise: "#5ec6d0", teal: "#1f5c5a", coral: "#ff7a59" };

export interface GlassPane {
  points: ArtPoint[];
  fill: string;
  /** How much light the pane lets through, 0 to 1. */
  light: number;
}

/** A lead line across the tile: down along one V edge, up along another. */
interface Crease {
  /** The first peak. Peaks repeat every tile, so the line never ends. */
  peak: ArtPoint;
  down: number;
  up: number;
}

/** A crease's peaks and valleys, a few tiles past both sides. */
function corners({ peak, down, up }: Crease): ArtPoint[] {
  const next: ArtPoint = [peak[0] + TILE, peak[1]];
  const valley = meet(peak, down, next, up);
  return [-2, -1, 0, 1, 2].flatMap((k): ArtPoint[] => [
    [peak[0] + k * TILE, peak[1]],
    [valley[0] + k * TILE, valley[1]],
  ]);
}

/** Where a cut from `from` at `angle` lands on a crease, nearest first. */
function land(from: ArtPoint, angle: number, line: ArtPoint[]): ArtPoint {
  const hits = line.slice(1).flatMap((b, i): ArtPoint[] => {
    const a = line[i] ?? b;
    const hit = meet(from, angle, a, segmentAngle(a, b));
    return hit[0] >= a[0] && hit[0] <= b[0] ? [hit] : [];
  });
  const far = (p: ArtPoint) => Math.hypot(p[0] - from[0], p[1] - from[1]);
  return hits.sort((p, q) => far(p) - far(q))[0] ?? from;
}

type Light = readonly [fill: string, light: number];

/**
 * The panes between two creases: one cut from each of their four corners in
 * a tile (the upper line's peak and valley, then the lower line's), so every
 * pane has straight sides and shares each of them with a neighbour.
 */
function band(
  upper: Crease,
  lower: Crease,
  cuts: readonly [number, number, number, number],
  lights: readonly Light[],
): GlassPane[] {
  const top = corners(upper);
  const bottom = corners(lower);
  const at = (line: ArtPoint[], i: number): ArtPoint => line[i] ?? [0, 0];
  const lines = [
    ...[4, 5].map((i, k) => {
      const from = at(top, i);
      return [from, land(from, cuts[k] ?? 90, bottom)] as const;
    }),
    ...[4, 5].map((i, k) => {
      const from = at(bottom, i);
      return [land(from, cuts[k + 2] ?? 90, top), from] as const;
    }),
  ]
    // Into one tile's run, in reading order along the upper line.
    .map(([a, b]) => {
      const shift = Math.floor((a[0] - upper.peak[0]) / TILE + 1e-6) * TILE;
      return [
        [a[0] - shift, a[1]] as ArtPoint,
        [b[0] - shift, b[1]] as ArtPoint,
      ] as const;
    })
    .sort((p, q) => p[0][0] - q[0][0] || p[1][0] - q[1][0]);

  return lines.map(([a, b], i) => {
    const wrap = i === lines.length - 1;
    const [c, d] = lines[(i + 1) % lines.length] ?? [a, b];
    const x = wrap ? TILE : 0;
    const [fill, light] = lights[i] ?? [tone.teal, 0];
    return {
      points: [a, [c[0] + x, c[1]], [d[0] + x, d[1]], b],
      fill,
      light,
    };
  });
}

/** One tile's worth of glass: eight panes that share every edge. */
export function glassPanes(): GlassPane[] {
  const first: Crease = { peak: [20, 4], down: edge.f, up: edge.a };
  const second: Crease = { peak: [84, 118], down: edge.e, up: edge.b };
  const third: Crease = {
    ...first,
    peak: [first.peak[0], first.peak[1] + TILE],
  };
  return [
    ...band(
      first,
      second,
      [edge.d, edge.d, edge.c, 90],
      [
        [tone.turquoise, 0.8],
        [tone.teal, 0.5],
        [tone.turquoise, 0.35],
        [tone.turquoise, 0.1],
      ],
    ),
    ...band(
      second,
      third,
      [edge.c, edge.d, edge.d, edge.c],
      [
        [tone.teal, 0.6],
        [tone.turquoise, 0.55],
        [tone.coral, 0.3],
        [tone.turquoise, 0.2],
      ],
    ),
  ];
}

/**
 * Glass (Seen, lit): one sheet of large facets, cut along the V's edges and
 * joined by thin leads. A pane that runs past the tile's side is drawn again
 * on the other side, so the sheet repeats with no seam.
 */
export function glassTile(): string {
  const shifts = [-TILE, 0, TILE];
  const panes = glassPanes().flatMap(({ points, fill, light }) =>
    shifts.flatMap((dx) =>
      shifts.flatMap((dy) => {
        const moved = points.map(([x, y]): ArtPoint => [x + dx, y + dy]);
        const inside = ([0, 1] as const).every(
          (axis) =>
            Math.max(...moved.map((p) => p[axis])) > 0 &&
            Math.min(...moved.map((p) => p[axis])) < TILE,
        );
        return inside
          ? `<polygon fill="${fill}" fill-opacity="${light}" points="${pts(moved)}"/>`
          : [];
      }),
    ),
  );
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}" stroke="${tone.turquoise}" stroke-width=".75">${panes.join("")}</svg>`;
}
