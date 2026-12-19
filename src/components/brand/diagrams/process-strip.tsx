import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  line,
  type ArtPoint,
  type ArtShape,
  type ArtStroke,
} from "@/components/brand/art/kit";
import { ArtShapes, type Rendering } from "@/components/brand/art/render";
import { twoDigits } from "@/components/worlds/indexes";

// The process diagram (spec 0020.2, AC-S5): a 960 wide strip above a
// door's steps, one facet node per step, joined by lines with a small V
// notch, in reading order (right to left in Arabic). The drawing never
// mirrors: only the node order follows the language. The steps list below
// it stays the real content, so the strip is decoration.

export const STRIP = { width: 960, height: 190, top: 48 } as const;

/** Strips draw for 2 to 6 steps; one step is no process. */
export const stripCounts = { min: 2, max: 6 } as const;

const NODE = 96;
const NOTCH = 48;

/** One node: a downward wedge cut like the V, split into its two faces. */
function node(center: number, order: number): ArtShape[] {
  const tl: ArtPoint = [center - NODE / 2, STRIP.top];
  const tr: ArtPoint = [center + NODE / 2, STRIP.top];
  const apex = meet(tl, edge.e, tr, edge.a);
  const split: ArtPoint = [apex[0], STRIP.top];
  return [
    facet([tl, split, apex], { fill: "light", stroke: "line", order }),
    facet([split, tr, apex], { fill: "dark", stroke: "line", order }),
  ];
}

/** The node centres along the strip, in reading order. */
export function stripCenters(count: number, rtl: boolean): number[] {
  const spacing = STRIP.width / count;
  return Array.from({ length: count }, (_, i) => {
    const offset = (i + 0.5) * spacing;
    return rtl ? STRIP.width - offset : offset;
  });
}

/** The apex depth of a node, for placing the labels under it. */
export const nodeDepth = (): number =>
  meet([0, 0], edge.e, [NODE, 0], edge.a)[1];

/** Lit strokes are the ground colour, so a lit strip joins its nodes in `note`. */
export function stripShapes(
  count: number,
  rtl = false,
  join: ArtStroke = "line",
): ArtShape[] {
  const centers = stripCenters(count, rtl);
  return centers.flatMap((center, i) => {
    const nodes = node(center, i * 2);
    const next = centers[i + 1];
    if (next === undefined) return nodes;
    const [from, to] = center < next ? [center, next] : [next, center];
    const start: ArtPoint = [from + NODE / 2, STRIP.top];
    const end: ArtPoint = [to - NODE / 2, STRIP.top];
    const middle = (start[0] + end[0]) / 2;
    const notchStart: ArtPoint = [middle - NOTCH / 2, STRIP.top];
    const notchEnd: ArtPoint = [middle + NOTCH / 2, STRIP.top];
    const dip = meet(notchStart, edge.e, notchEnd, edge.a);
    const points: ArtPoint[] = [start, notchStart, dip, notchEnd, end];
    return [
      ...nodes,
      line(rtl ? [...points].reverse() : points, {
        stroke: join,
        order: i * 2 + 1,
      }),
    ];
  });
}

/** The longest title that fits under a node; longer ones show numbers only. */
export const titleBudget = (count: number): number =>
  Math.floor(STRIP.width / count / 11);

export function ProcessStrip({
  titles,
  rendering = "drawn",
  rtl = false,
  className,
}: {
  /** The step titles from the CMS, in order. */
  titles: readonly string[];
  rendering?: Rendering;
  rtl?: boolean;
  className?: string;
}) {
  const count = titles.length;
  if (count < stripCounts.min || count > stripCounts.max) return null;
  const centers = stripCenters(count, rtl);
  const below = STRIP.top + nodeDepth();
  const showTitles = titles.every(
    (title) => title.length <= titleBudget(count),
  );
  return (
    <ArtFrame
      name="process-strip"
      layer="hero"
      rendering={rendering}
      window={{ x: 0, y: 0, width: STRIP.width, height: STRIP.height }}
      className={className}
    >
      <ArtShapes
        shapes={stripShapes(count, rtl, rendering === "lit" ? "note" : "line")}
        rendering={rendering}
      />
      {centers.map((center, i) => (
        <g key={center}>
          <text
            className="art-label"
            x={Math.round(center)}
            y={Math.round(below + 36)}
            textAnchor="middle"
            direction="ltr"
          >
            {twoDigits(i + 1)}
          </text>
          {showTitles ? (
            <text
              className="art-label art-step-title"
              x={Math.round(center)}
              y={Math.round(below + 64)}
              textAnchor="middle"
            >
              {titles[i]}
            </text>
          ) : null}
        </g>
      ))}
    </ArtFrame>
  );
}
