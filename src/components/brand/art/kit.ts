// The art kit (spec 0020.1, AC-K1): the only shapes any piece of brand art
// is built from. Pure functions that return plain data, never JSX, so every
// piece can export a `shapes()` list that the tests walk (spec 0020, AC-1)
// and that `ArtShapes` renders. Points are y down in board units; angles
// are degrees, y up, as in ./geometry.

import { vEye, vFacets } from "@/components/hero/v3d/geometry";

import {
  edge,
  glyphAngles,
  go,
  meet,
  segmentAngle,
  type GlyphPoint,
} from "./geometry";

export type ArtPoint = GlyphPoint;

export type ArtKind =
  "facet" | "plate" | "line" | "eye" | "qamariya" | "annotation";

/** A fill, by role. The rendering (drawn or lit) maps it to a colour. */
export type ArtFill =
  | "light"
  | "dark"
  | "lead"
  | "glass-1"
  | "glass-2"
  | "glass-3"
  | "glass-4"
  | "glass-5";

/** A stroke, by role: linework, an amber note, or a lead (ground) line. */
export type ArtStroke = "line" | "note" | "lead";

export interface ArtPoly {
  points: readonly ArtPoint[];
  closed: boolean;
  fill?: ArtFill;
  stroke?: ArtStroke;
}

export interface ArtCircle {
  cx: number;
  cy: number;
  r: number;
  fill?: ArtFill;
  stroke?: ArtStroke;
}

/** An arc from `from` to `to` degrees (y up, counterclockwise). */
export interface ArtArc {
  cx: number;
  cy: number;
  r: number;
  from: number;
  to: number;
  stroke: ArtStroke;
}

export interface ArtShape {
  kind: ArtKind;
  polys: readonly ArtPoly[];
  circles?: readonly ArtCircle[];
  arcs?: readonly ArtArc[];
  /** A name for CSS (hover, loops), written as `data-part`. */
  part?: string;
  /** The entrance order (`--i`), so parts draw in one after another. */
  order?: number;
  /** The piece's main plate or pane: it must sit inside the card crop. */
  main?: boolean;
  /**
   * One of the logo's own four facets (spec 0020, AC-1): its inner edges
   * keep the logo's angles, and the check confirms it is the logo's shape.
   */
  logo?: boolean;
}

export type ArtLayer = "hero" | "scene" | "mark";

export interface ArtBoard {
  width: number;
  height: number;
}

const boards: Record<ArtLayer, ArtBoard> = {
  hero: { width: 960, height: 720 },
  scene: { width: 640, height: 480 },
  mark: { width: 48, height: 48 },
};

/** The board size of a layer (spec 0020, AC-3). */
export function boardOf(layer: ArtLayer): ArtBoard {
  return boards[layer];
}

/** The 320 by 320 card crop of a scene (spec 0020.2, AC-S3). */
export const sceneCrop = { x: 160, y: 80, width: 320, height: 320 } as const;

const TOLERANCE = 0.6;

/** Whether an angle (degrees, folded) is one the kit allows. */
export function isAllowedAngle(angle: number): boolean {
  return glyphAngles().some((ok) => {
    const d = Math.abs(angle - ok) % 180;
    return Math.min(d, 180 - d) <= TOLERANCE;
  });
}

/** The edges of a poly, as point pairs. */
export function edgesOf(poly: ArtPoly): [ArtPoint, ArtPoint][] {
  const list = poly.points;
  const pairs = list
    .slice(1)
    .map((b, i): [ArtPoint, ArtPoint] => [list[i] ?? b, b]);
  const first = list[0];
  const last = list[list.length - 1];
  if (poly.closed && first && last && list.length > 2) {
    pairs.push([last, first]);
  }
  return pairs;
}

function assertAngles(points: readonly ArtPoint[], closed: boolean): void {
  for (const [a, b] of edgesOf({ points, closed })) {
    const angle = segmentAngle(a, b);
    if (!isAllowedAngle(angle)) {
      throw new Error(
        `Art edge at ${angle.toFixed(1)} degrees is not one of the V's angles`,
      );
    }
  }
}

interface Style {
  fill?: ArtFill;
  stroke?: ArtStroke;
  part?: string;
  order?: number;
  main?: boolean;
}

const meta = ({ part, order, main }: Style) => ({
  ...(part ? { part } : {}),
  ...(order === undefined ? {} : { order }),
  ...(main ? { main } : {}),
});

/** A triangle whose edges all run at allowed angles; throws otherwise. */
export function facet(
  points: readonly [ArtPoint, ArtPoint, ArtPoint],
  style: Style = { fill: "light" },
): ArtShape {
  assertAngles(points, true);
  return {
    kind: "facet",
    polys: [{ points, closed: true, fill: style.fill, stroke: style.stroke }],
    ...meta(style),
  };
}

/** Straight linework at allowed angles; throws otherwise. */
export function line(
  points: readonly ArtPoint[],
  style: Style = { stroke: "line" },
): ArtShape {
  assertAngles(points, false);
  return {
    kind: "line",
    polys: [{ points, closed: false, stroke: style.stroke ?? "line" }],
    ...meta(style),
  };
}

/** The four top corners of a plate: left, top, right, bottom. */
export interface PlateCorners {
  left: ArtPoint;
  top: ArtPoint;
  right: ArtPoint;
  bottom: ArtPoint;
}

/**
 * A plate's top face, centered on `center`, `width` wide. Its edges run at
 * 35.7 and 142.0 degrees (two of the V's own edges), so its vertical
 * diagonal (top to bottom) is about 0.75 of its width.
 */
export function plateCorners(center: ArtPoint, width: number): PlateCorners {
  const unitTop: ArtPoint = [0, -0.5];
  const unitBottom: ArtPoint = [0, 0.5];
  const unitLeft = meet(unitTop, edge.a, unitBottom, edge.f);
  const unitRight = meet(unitTop, edge.f, unitBottom, edge.a);
  const scale = width / (unitRight[0] - unitLeft[0]);
  const at = ([x, y]: ArtPoint): ArtPoint => [
    center[0] + x * scale,
    center[1] + y * scale,
  ];
  return {
    left: at(unitLeft),
    top: at(unitTop),
    right: at(unitRight),
    bottom: at(unitBottom),
  };
}

/**
 * A flat slab seen from above (spec 0020.1, AC-K1): two facet triangles
 * split along the vertical diagonal (left light, right dark, like the V's
 * wings) and two upright side faces `thickness` deep. With `solid: false`
 * it is an outline over the ground, so a plate behind it stays hidden.
 */
export function plate(
  center: ArtPoint,
  width: number,
  thickness: number,
  style: Style & { solid?: boolean } = {},
): ArtShape {
  const { left, top, right, bottom } = plateCorners(center, width);
  const down = ([x, y]: ArtPoint): ArtPoint => [x, y + thickness];
  const solid = style.solid ?? true;
  const stroke = style.stroke ?? "line";
  const faces: ArtPoly[] = [
    {
      points: [left, bottom, down(bottom), down(left)],
      closed: true,
      fill: solid ? "dark" : "lead",
      stroke,
    },
    {
      points: [bottom, right, down(right), down(bottom)],
      closed: true,
      fill: solid ? "dark" : "lead",
      stroke,
    },
    {
      points: [left, top, bottom],
      closed: true,
      fill: solid ? "light" : "lead",
      stroke,
    },
    {
      points: [top, right, bottom],
      closed: true,
      fill: solid ? "dark" : "lead",
      stroke,
    },
  ];
  for (const face of faces) assertAngles(face.points, true);
  return { kind: "plate", polys: faces, ...meta(style) };
}

/**
 * The logo's eye (spec 0020.1, AC-K1): the ring and the pupil with its cut
 * highlight, in `vEye`'s proportions, the ring `radius` wide. The only
 * full circles in the system.
 */
export function eye(
  center: ArtPoint,
  radius: number,
  style: Style = {},
): ArtShape {
  const scale = radius / vEye.ring.r;
  const at = (cx: number, cy: number): [number, number] => [
    center[0] + (cx - vEye.ring.cx) * scale,
    center[1] - (cy - vEye.ring.cy) * scale,
  ];
  const [px, py] = at(vEye.pupil.cx, vEye.pupil.cy);
  const [hx, hy] = at(vEye.highlight.cx, vEye.highlight.cy);
  return {
    kind: "eye",
    polys: [],
    circles: [
      { cx: center[0], cy: center[1], r: radius, stroke: "line" },
      { cx: px, cy: py, r: vEye.pupil.r * scale, fill: "dark" },
      { cx: hx, cy: hy, r: vEye.highlight.r * scale, fill: "lead" },
    ],
    ...meta(style),
  };
}

/** The qamariya's radii, as parts of its radius (spec 0020.1, AC-K1). */
export const qamariyaRings = {
  outer: 1,
  inner: 0.62,
  hub: vEye.pupil.r / vEye.ring.r,
} as const;

/** The radial steps of the qamariya's two half rings, in degrees. */
export const qamariyaSteps = { outer: 18, inner: 30 } as const;

const glassOrder: readonly ArtFill[] = [
  "glass-1",
  "glass-2",
  "glass-3",
  "glass-4",
  "glass-5",
];

const polar = ([cx, cy]: ArtPoint, r: number, degrees: number): ArtPoint => {
  const t = (degrees * Math.PI) / 180;
  return [cx + r * Math.cos(t), cy - r * Math.sin(t)];
};

/** One half ring of panes, each split into two triangles. */
function halfRing(
  center: ArtPoint,
  inner: number,
  outer: number,
  step: number,
  offset: number,
): ArtPoly[] {
  const panes = Math.round(180 / step);
  return Array.from({ length: panes }, (_, i) => {
    const a = i * step;
    const b = a + step;
    const p1 = polar(center, inner, a);
    const p2 = polar(center, outer, a);
    const p3 = polar(center, outer, b);
    const p4 = polar(center, inner, b);
    const fill = (k: number) => glassOrder[(i * 2 + k + offset) % 5];
    return [
      { points: [p1, p2, p3], closed: true, fill: fill(0), stroke: "lead" },
      { points: [p1, p3, p4], closed: true, fill: fill(1), stroke: "lead" },
    ] satisfies ArtPoly[];
  }).flat();
}

/**
 * The Sana'a half moon window (spec 0020.1, AC-K1): an outer half ring of
 * 10 panes (every 18 degrees), an inner half ring of 6 (every 30), each
 * pane split into two glass triangles, and the eye's pupil as its hub.
 */
export function qamariya(
  center: ArtPoint,
  radius: number,
  style: Style = {},
): ArtShape {
  const outer = radius * qamariyaRings.outer;
  const inner = radius * qamariyaRings.inner;
  const hub = radius * qamariyaRings.hub;
  return {
    kind: "qamariya",
    polys: [
      ...halfRing(center, inner, outer, qamariyaSteps.outer, 0),
      ...halfRing(center, hub, inner, qamariyaSteps.inner, 2),
    ],
    circles: [{ cx: center[0], cy: center[1], r: hub, fill: "dark" }],
    ...meta(style),
  };
}

/** Maps a logo point (y up, the logo 2 wide) onto a board at `center`. */
export function fromLogo(center: ArtPoint, scale: number) {
  return ([x, y]: readonly [number, number]): ArtPoint => [
    center[0] + x * scale,
    center[1] - y * scale,
  ];
}

/**
 * The logo's own four facets (spec 0020, AC-1), `scale` board units per
 * logo unit, the V centred on `center`: outer facets light, inner dark, as
 * in the logo. Each is its own shape, so a piece can lift one on hover.
 */
export function logoFacets(
  center: ArtPoint,
  scale: number,
  style: Style = {},
): ArtShape[] {
  const map = fromLogo(center, scale);
  return vFacets.map((f, i) => ({
    kind: "facet",
    logo: true,
    polys: [
      {
        points: f.corners.map(map),
        closed: true,
        fill: f.top === "turquoise" ? "light" : "dark",
        stroke: style.stroke ?? "line",
      },
    ],
    part: `${style.part ?? "facet"}-${i}`,
    order: (style.order ?? 0) + i,
    ...(style.main ? { main: true } : {}),
  }));
}

/** A blueprint angle mark: an arc at `vertex` between two angles. */
export function angleMark(
  vertex: ArtPoint,
  from: number,
  to: number,
  radius: number,
  style: Style = {},
): ArtShape {
  return {
    kind: "annotation",
    polys: [],
    arcs: [
      { cx: vertex[0], cy: vertex[1], r: radius, from, to, stroke: "note" },
    ],
    ...meta(style),
  };
}

/** A dimension line from `a` to `b` with a short tick across each end. */
export function dimension(
  a: ArtPoint,
  b: ArtPoint,
  tick = 6,
  style: Style = {},
): ArtShape {
  const across = segmentAngle(a, b) + 90;
  const ticks = [a, b].map((p): ArtPoly => ({
    points: [go(p, across, tick), go(p, across, -tick)],
    closed: false,
    stroke: "note",
  }));
  return {
    kind: "annotation",
    polys: [{ points: [a, b], closed: false, stroke: "note" }, ...ticks],
    ...meta(style),
  };
}

/** A leader or extension line, outline only, in the note colour. */
export function leader(
  points: readonly ArtPoint[],
  style: Style = {},
): ArtShape {
  return {
    kind: "annotation",
    polys: [{ points, closed: false, stroke: "note" }],
    ...meta(style),
  };
}

/** Every point a shape touches, arcs and circles by their bounds. */
export function pointsOf(shape: ArtShape): ArtPoint[] {
  const fromCircles = [...(shape.circles ?? []), ...(shape.arcs ?? [])].flatMap(
    ({ cx, cy, r }): ArtPoint[] => [
      [cx - r, cy - r],
      [cx + r, cy + r],
    ],
  );
  return [...shape.polys.flatMap((poly) => poly.points), ...fromCircles];
}
