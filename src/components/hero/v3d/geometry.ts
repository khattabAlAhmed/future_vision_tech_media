// The Future Vision logo as data: the V's four triangular facets and the
// eye inside it, traced from the brand logo (docs/design/brand/logo.svg).
// The flat mark (`LogoMark`, an SVG on the server), the hero's `VMark` and
// the 3D moment all read these, so they always line up. Units: the logo is
// 2 wide and 1.625 tall, centered on the origin, y up (SVG flips it). The
// logo is never mirrored in RTL, and it is not symmetric: the right wing
// rises higher than the left.

export type Point = readonly [number, number];

/** Brand colors the logo uses, by their primitive CSS variable in globals.css. */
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
  /** A triangle, in order around its edge. */
  corners: readonly [Point, Point, Point];
  /** Fill from the top of the V to its point (the same color in the logo). */
  top: VColor;
  bottom: VColor;
  opacity: number;
  /** An edge drawn as an amber rim (two corner indexes). The logo has none. */
  rim: readonly [number, number] | null;
}

/** The logo's corners, named once so shared edges stay exactly shared. */
export const vCorners = {
  leftTip: [-1, 0.3586],
  leftBase: [-0.6917, -0.3877],
  point: [-0.1485, -0.8125],
  valley: [-0.1485, -0.3445],
  rightTip: [1, 0.7232],
  rightBase: [0.4398, -0.3896],
} as const satisfies Record<string, Point>;

const c = vCorners;

export const vFacets: readonly Facet[] = [
  {
    name: "leftOuter",
    side: -1,
    inner: false,
    corners: [c.leftTip, c.leftBase, c.point],
    top: "turquoise",
    bottom: "turquoise",
    opacity: 1,
    rim: null,
  },
  {
    name: "leftInner",
    side: -1,
    inner: true,
    corners: [c.leftTip, c.point, c.valley],
    top: "teal",
    bottom: "teal",
    opacity: 1,
    rim: null,
  },
  {
    name: "rightInner",
    side: 1,
    inner: true,
    corners: [c.valley, c.rightTip, c.point],
    top: "turquoise",
    bottom: "turquoise",
    opacity: 1,
    rim: null,
  },
  {
    name: "rightOuter",
    side: 1,
    inner: false,
    corners: [c.rightTip, c.rightBase, c.point],
    top: "teal",
    bottom: "teal",
    opacity: 1,
    rim: null,
  },
];

/**
 * The eye inside the V: a turquoise ring that shows only above the V's two
 * top edges, and a deep teal pupil with a round highlight cut from its top
 * inline end. Circles as center and radius, in the same units.
 */
export const vEye = {
  ring: { cx: -0.1335, cy: 0.1452, r: 0.6429, width: 0.0489 },
  pupil: { cx: -0.141, cy: 0.1292, r: 0.1917 },
  highlight: { cx: 0.0113, cy: 0.2815, r: 0.1259 },
} as const;

export const vSize = { width: 2, height: 1.625 } as const;

/** The SVG viewBox around the whole logo (y down). */
export const vViewBox = `-1 ${-vSize.height / 2} ${vSize.width} ${vSize.height}`;

/**
 * The region above the V's top edges, as SVG points (y down): the ring is
 * clipped to it, so it disappears behind the wings as in the logo.
 */
export const aboveVPoints = (): string => {
  const half = vSize.height / 2;
  const pts: Point[] = [[-1, half], [1, half], c.rightTip, c.valley, c.leftTip];
  return pts.map(([x, y]) => `${x},${-y}`).join(" ");
};

/** A facet's triangle as flat x, y pairs. */
export function facetTriangles(facet: Facet): number[] {
  return facet.corners.flatMap(([x, y]) => [x, y]);
}

/** Vertices per facet in the vertex buffer (one triangle each). */
export const verticesPerFacet = 3;

/** Every facet's triangle, in `vFacets` order, three vertices each. */
export const vVertices = (): Float32Array =>
  new Float32Array(vFacets.flatMap(facetTriangles));

export function facetCentroid(facet: Facet): Point {
  const sum = facet.corners.reduce<Point>(
    ([sx, sy], [x, y]) => [sx + x, sy + y],
    [0, 0],
  );
  const n = facet.corners.length;
  return [sum[0] / n, sum[1] / n];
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
