import type { CSSProperties } from "react";

import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge } from "@/components/brand/art/geometry";
import {
  angleMark,
  boardOf,
  dimension,
  eye,
  fromLogo,
  leader,
  line,
  logoFacets,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";
import {
  vCorners,
  vEye,
  vFacets,
  vSize,
  type Facet,
} from "@/components/hero/v3d/geometry";
import type { Dictionary } from "@/lib/i18n/dictionary";

// The Built emblem (spec 0020.2, AC-S1), grown from the blueprint V: the
// logo's four facets solid on a faint 24 unit grid, the corners A to F with
// their coordinates, the width and height dimensions and the edge angles,
// every figure derived from the geometry. On a 960 by 720 board, `drawn`.
// At full, hovering a facet lifts it and lights its three corner angles
// (art.css); the same angles are always in the caption list below it.

const CENTER: ArtPoint = [480, 340];
const SCALE = 250;
const GRID = 24;
const map = fromLogo(CENTER, SCALE);
const half = vSize.height / 2;

/** "+0.359": a sign and three decimals, Latin digits. */
export const coordinate = (value: number): string =>
  `${value < 0 ? "-" : "+"}${Math.abs(value).toFixed(3)}`;

const degrees = (value: number) => `${value.toFixed(1)}°`;

/** Each facet's three corner angles, in degrees, in corner order. */
export function facetAngles(facet: Facet): [number, number, number] {
  const [a, b, c] = facet.corners;
  const at = (
    p: readonly [number, number],
    q: readonly [number, number],
    r: readonly [number, number],
  ) => {
    const u = [q[0] - p[0], q[1] - p[1]] as const;
    const v = [r[0] - p[0], r[1] - p[1]] as const;
    const cos =
      (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v));
    return (Math.acos(Math.min(1, Math.max(-1, cos))) * 180) / Math.PI;
  };
  return [at(a, b, c), at(b, c, a), at(c, a, b)];
}

/** The three edge angles the drawing marks, at the vertex each is read. */
const edgeMarks = [
  { at: vCorners.point, from: 0, to: edge.a, value: edge.a, dx: 72, dy: -8 },
  {
    at: vCorners.rightTip,
    from: 180,
    to: 180 + edge.b,
    value: edge.b,
    dx: -150,
    dy: 46,
  },
  {
    at: vCorners.leftTip,
    from: -(180 - edge.e),
    to: 0,
    value: 180 - edge.e,
    dx: 70,
    dy: 30,
  },
] as const;

/** A line of text in the drawing, on its baseline, in board units. */
interface EmblemLabel {
  text: string;
  x: number;
  y: number;
  anchor: "start" | "middle" | "end";
}

/**
 * Where each corner's letter and coordinates sit: on clear ground, never
 * across a facet or a dimension line (built-emblem.test.ts). A label that
 * cannot sit beside its corner is tied to it by a `leader`, listed from the
 * corner outwards.
 */
const cornerPlaces: Record<
  keyof typeof vCorners,
  Omit<EmblemLabel, "text"> & { leader?: readonly ArtPoint[] }
> = {
  leftTip: { x: 212, y: 262, anchor: "end" },
  leftBase: { x: 242, y: 534, anchor: "start", leader: [[307, 516]] },
  point: { x: 443, y: 583, anchor: "middle" },
  // The valley is walled in by the wings, so its label goes up into the
  // open part of the ring, round the pupil.
  valley: {
    x: 446,
    y: 217,
    anchor: "middle",
    leader: [
      [376, 336],
      [376, 224],
    ],
  },
  rightTip: { x: 730, y: 112, anchor: "middle", leader: [[730, 119]] },
  rightBase: { x: 555, y: 502, anchor: "start", leader: [[590, 484]] },
};

const corners = Object.entries(vCorners).map(([name, point], index) => ({
  point,
  letter: String.fromCharCode(65 + index),
  ...cornerPlaces[name as keyof typeof vCorners],
}));

const width = {
  y: 610,
  left: map(vCorners.leftTip)[0],
  right: map(vCorners.rightTip)[0],
};
const height = {
  x: 800,
  top: CENTER[1] - half * SCALE,
  bottom: CENTER[1] + half * SCALE,
};

/** Every label that always shows: the corners, the edge angles, the sizes. */
export function emblemLabels(): EmblemLabel[] {
  return [
    ...corners.map(({ letter, point, x, y, anchor }) => ({
      text: `${letter} ${coordinate(point[0])}, ${coordinate(point[1])}`,
      x,
      y,
      anchor,
    })),
    ...edgeMarks.map((mark) => {
      const [x, y] = map(mark.at);
      return {
        text: degrees(mark.value),
        x: Math.round(x + mark.dx),
        y: Math.round(y + mark.dy),
        anchor: "start" as const,
      };
    }),
    {
      text: vSize.width.toFixed(3),
      x: CENTER[0],
      y: width.y + 36,
      anchor: "middle",
    },
    {
      text: vSize.height.toFixed(3),
      x: height.x + 18,
      y: CENTER[1] + 6,
      anchor: "start",
    },
  ];
}

/** The lines from the corners to the labels that sit away from them. */
const labelLeaders = (): ArtShape[] =>
  corners.flatMap(({ point, leader: path }) =>
    path ? [leader([map(point), ...path], { part: "label-leader" })] : [],
  );

function grid(): ArtShape[] {
  const { width: w, height: h } = boardOf("hero");
  const across = Array.from({ length: Math.floor(h / GRID) + 1 }, (_, i) =>
    line(
      [
        [0, i * GRID],
        [w, i * GRID],
      ],
      { part: "grid", order: 0 },
    ),
  );
  const down = Array.from({ length: Math.floor(w / GRID) + 1 }, (_, i) =>
    line(
      [
        [i * GRID, 0],
        [i * GRID, h],
      ],
      { part: "grid", order: 0 },
    ),
  );
  return [...across, ...down];
}

/**
 * The emblem's shapes; without `labels`, only the eye and the facets.
 * Without `leaders`, no lines to the corner labels: for a copy of the
 * drawing that carries no text (the share image).
 */
export function shapes({
  labels = true,
  leaders = true,
}: { labels?: boolean; leaders?: boolean } = {}): ArtShape[] {
  const ringCenter = map([vEye.ring.cx, vEye.ring.cy]);
  const core: ArtShape[] = [
    eye(ringCenter, vEye.ring.r * SCALE, { part: "eye", order: 1 }),
    ...logoFacets(CENTER, SCALE, { part: "facet", order: 2 }),
  ];
  if (!labels) return core;
  const pointAt = map(vCorners.point);
  return [
    ...grid(),
    ...core,
    dimension([width.left, width.y], [width.right, width.y], 8, { order: 7 }),
    leader([map(vCorners.leftTip), [width.left, width.y + 10]], { order: 7 }),
    leader([map(vCorners.rightTip), [width.right, width.y + 10]], { order: 7 }),
    dimension([height.x, height.top], [height.x, height.bottom], 8, {
      order: 7,
    }),
    leader(
      [
        [ringCenter[0], height.top],
        [height.x + 10, height.top],
      ],
      {
        order: 7,
      },
    ),
    leader([pointAt, [height.x + 10, pointAt[1]]], { order: 7 }),
    ...edgeMarks.map((mark) =>
      angleMark(map(mark.at), mark.from, mark.to, 56, { order: 8 }),
    ),
    ...(leaders ? labelLeaders() : []),
  ];
}

function Labels() {
  return (
    <>
      {/* The leaders hide with the labels they lead to. */}
      <g className="art-label">
        <ArtShapes shapes={labelLeaders()} rendering="drawn" />
      </g>
      {emblemLabels().map(({ text, x, y, anchor }) => (
        <text
          key={`${x}-${y}`}
          className="art-label"
          x={x}
          y={y}
          textAnchor={anchor}
        >
          {text}
        </text>
      ))}
      {vFacets.map((facet, i) => {
        const angles = facetAngles(facet);
        const points = facet.corners.map(map);
        const [cx, cy] = points.reduce(
          ([sx, sy], [x, y]) => [sx + x / 3, sy + y / 3],
          [0, 0],
        );
        return points.map(([x, y], k) => (
          <text
            key={`${i}-${k}`}
            className="art-label art-facet-angle"
            data-angle-of={i}
            x={Math.round(x + (cx - x) * 0.34)}
            y={Math.round(y + (cy - y) * 0.34 + 6)}
            textAnchor="middle"
            style={{ "--i": i } as CSSProperties}
          >
            {degrees(angles[k] ?? 0)}
          </text>
        ));
      })}
    </>
  );
}

/**
 * The V's angles as real text under the drawing, so nothing is hover only
 * and nothing is in the drawing only (AC-S1).
 */
function Caption({ words }: { words: Dictionary["art"]["emblem"] }) {
  return (
    <div className="mt-4 text-caption text-ink-muted">
      <p className="font-semibold text-ink">{words.caption}</p>
      <ul className="label-mono mt-2 grid gap-x-6 gap-y-1 sm:grid-cols-2">
        {vFacets.map((facet) => (
          <li key={facet.name}>
            {`${words.facets[facet.name]}: `}
            <bdi dir="ltr">{facetAngles(facet).map(degrees).join(", ")}</bdi>
          </li>
        ))}
        <li>
          {`${words.edges}: `}
          <bdi dir="ltr">
            {edgeMarks.map((mark) => degrees(mark.value)).join(", ")}
          </bdi>
        </li>
      </ul>
    </div>
  );
}

/** The window round the V alone, for the small variant on the door panels. */
const smallWindow = {
  x: width.left - 24,
  y: height.top - 24,
  width: width.right - width.left + 48,
  height: height.bottom - height.top + 48,
};

export function BuiltEmblem({
  words,
  labels = true,
  small = false,
  deferred = false,
  className,
}: {
  /** `dictionary.art`; with labels, it carries the caption list. */
  words?: Dictionary["art"];
  labels?: boolean;
  /** Only the V, tightly framed: for the home door panels and menus. */
  small?: boolean;
  deferred?: boolean;
  className?: string;
}) {
  const withLabels = labels && !small;
  return (
    <>
      <ArtFrame
        name="built-emblem"
        layer="hero"
        rendering="drawn"
        fixedDirection
        deferred={deferred}
        window={small ? smallWindow : undefined}
        className={className}
      >
        <ArtShapes
          shapes={shapes({ labels: withLabels, leaders: false })}
          rendering="drawn"
        />
        {withLabels ? <Labels /> : null}
      </ArtFrame>
      {withLabels && words ? <Caption words={words.emblem} /> : null}
    </>
  );
}
