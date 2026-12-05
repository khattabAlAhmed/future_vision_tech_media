// The V of the logo as data (spec 0012): four faceted planes, the same
// shapes `scripts/generate-art.mjs` draws flat. The flat mark (`VMark`, an
// SVG on the server) and the 3D moment both read these, so the two always
// line up. Units: the V is 2 wide and 1.85 tall, centered on the origin,
// y up (the SVG flips it). The V is a logo: it is never mirrored in RTL.

export type Point = readonly [number, number];

/** Brand colors the V uses, by their primitive CSS variable in globals.css. */
export const vColorVariables = {
  turquoise: "--color-turquoise-400",
  teal: "--color-teal-700",
  ink: "--color-ink-800",
  paper: "--color-paper-50",
  amber: "--color-amber-400",
} as const;

export type VColor = keyof typeof vColorVariables;

export interface Facet {
  /** A physical side: the logo reads the same in both directions. */
  name: "leftOuter" | "leftInner" | "rightInner" | "rightOuter";
  /** -1 for the left wing, 1 for the right; the way it opens on scroll. */
  side: -1 | 1;
  inner: boolean;
  /** A convex quad, in order around its edge. */
  corners: readonly [Point, Point, Point, Point];
  /** Fill from the top of the V to its point. */
  top: VColor;
  bottom: VColor;
  opacity: number;
  /** The edge drawn as the amber rim, if any (two corner indexes). */
  rim: readonly [number, number] | null;
}

// From the art script's vMark (size 1), with y flipped and moved up by
// 0.025 so the bounding box is centered.
const top = 0.925;
const point = -0.925;
const fold = -0.225;
const notch = 0.405;

const mirror = ([x, y]: Point): Point => [-x, y];

const leftOuter: Facet["corners"] = [
  [-1, top],
  [-0.52, top],
  [0, fold],
  [0, point],
];
const leftInner: Facet["corners"] = [
  [-0.52, top],
  [-0.2, top],
  [0, notch],
  [0, fold],
];

export const vFacets: readonly Facet[] = [
  {
    name: "leftOuter",
    side: -1,
    inner: false,
    corners: leftOuter,
    top: "turquoise",
    bottom: "teal",
    opacity: 0.95,
    rim: [0, 3],
  },
  {
    name: "leftInner",
    side: -1,
    inner: true,
    corners: leftInner,
    top: "turquoise",
    bottom: "turquoise",
    opacity: 0.4,
    rim: null,
  },
  {
    name: "rightInner",
    side: 1,
    inner: true,
    corners: [
      mirror(leftInner[1]),
      mirror(leftInner[0]),
      mirror(leftInner[3]),
      mirror(leftInner[2]),
    ],
    top: "paper",
    bottom: "paper",
    opacity: 0.12,
    rim: null,
  },
  {
    name: "rightOuter",
    side: 1,
    inner: false,
    corners: [
      mirror(leftOuter[1]),
      mirror(leftOuter[0]),
      mirror(leftOuter[3]),
      mirror(leftOuter[2]),
    ],
    top: "teal",
    bottom: "ink",
    opacity: 0.9,
    rim: null,
  },
];

export const vSize = { width: 2, height: top - point } as const;

/** The SVG viewBox around the V (y down). */
export const vViewBox = `-1 ${-top} ${vSize.width} ${vSize.height}`;

/** The two triangles of a facet as flat x, y pairs (a fan from corner 0). */
export function facetTriangles(facet: Facet): number[] {
  const [a, b, c, d] = facet.corners;
  return [a, b, c, a, c, d].flatMap(([x, y]) => [x, y]);
}

/** Every facet's triangles, in `vFacets` order, six vertices each. */
export const vVertices = (): Float32Array =>
  new Float32Array(vFacets.flatMap(facetTriangles));

export function facetCentroid(facet: Facet): Point {
  const sum = facet.corners.reduce<Point>(
    ([sx, sy], [x, y]) => [sx + x, sy + y],
    [0, 0],
  );
  return [sum[0] / 4, sum[1] / 4];
}

/** A facet's corners as an SVG `points` value (y flipped to point down). */
export const svgPoints = (facet: Facet): string =>
  facet.corners.map(([x, y]) => `${x},${-y}`).join(" ");

/**
 * The line through two points as a unit normal and offset, so that
 * `|nx * x + ny * y - c|` is a point's distance from it.
 */
export function edgeLine(a: Point, b: Point): [number, number, number] {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = Math.hypot(dx, dy) || 1;
  const nx = -dy / length;
  const ny = dx / length;
  return [nx, ny, nx * a[0] + ny * a[1]];
}

/** The rim edge of a facet as [a, b] points, or null. */
export function rimEdge(facet: Facet): readonly [Point, Point] | null {
  if (!facet.rim) return null;
  const a = facet.corners[facet.rim[0]];
  const b = facet.corners[facet.rim[1]];
  return a && b ? [a, b] : null;
}

/**
 * A computed CSS color (`rgb(31, 92, 90)`, or six digit hex) as 0 to 1 sRGB
 * channels; null for anything else.
 */
export function parseColor(css: string): [number, number, number] | null {
  const value = css.trim();
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1];
  if (hex) {
    const n = Number.parseInt(hex, 16);
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }
  const rgb = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(value);
  if (!rgb) return null;
  const channels = [rgb[1], rgb[2], rgb[3]].map((part) => Number(part) / 255);
  const [r, g, b] = channels;
  if (r === undefined || g === undefined || b === undefined) return null;
  return channels.every((c) => c <= 1) ? [r, g, b] : null;
}
