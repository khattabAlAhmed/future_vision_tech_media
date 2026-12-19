import { ArtFrame } from "@/components/brand/art/art-frame";
import {
  line,
  qamariya,
  qamariyaRings,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";

// The Seen emblem (spec 0020.2, AC-S2): the Sana'a qamariya, Yemen's own
// coloured light, over its soft glow and above a thin letterbox screen
// line. On a 960 by 720 board, `lit`. The panes light up from the hub
// outwards; at full a slow light sweep crosses them every 9 seconds and a
// hovered pane glows brighter (art.css).

const CENTER: ArtPoint = [480, 470];
const RADIUS = 330;
const SCREEN_Y = 600;

/**
 * The pane colours, in a fixed order (spec 0020.2, value sourcing): coral
 * and amber burn at the crown, turquoise and teal cool the sides, paper
 * catches the light between them.
 */
const PANES: readonly ArtFill[] = [
  "glass-4",
  "glass-3",
  "glass-2",
  "glass-1",
  "glass-5",
  "glass-2",
  "glass-1",
  "glass-3",
];

export function shapes(): ArtShape[] {
  const window = qamariya(CENTER, RADIUS);
  const inner = RADIUS * qamariyaRings.inner;
  const isOuter = (points: readonly ArtPoint[]) =>
    points.some(
      ([x, y]) => Math.hypot(x - CENTER[0], y - CENTER[1]) > inner + 1,
    );
  const recolour = (polys: typeof window.polys) =>
    polys.map((poly, i) => ({ ...poly, fill: PANES[i % PANES.length] }));
  const hub = window.circles ?? [];
  const outer = recolour(window.polys.filter((p) => isOuter(p.points)));
  const innerPanes = recolour(
    window.polys.filter((p) => !isOuter(p.points)),
  ).map((poly, i) => ({ ...poly, fill: PANES[(i + 3) % PANES.length] }));
  return [
    line(
      [
        [120, SCREEN_Y],
        [840, SCREEN_Y],
      ],
      { stroke: "note", part: "screen", order: 0 },
    ),
    {
      kind: "qamariya",
      polys: innerPanes,
      circles: hub,
      part: "inner",
      order: 1,
    },
    {
      kind: "qamariya",
      polys: outer,
      // The hub again, unpainted: the check reads the window's centre from it.
      circles: hub.map(({ cx, cy, r }) => ({ cx, cy, r })),
      part: "outer",
      order: 4,
    },
  ];
}

/** The window round the qamariya alone, for the small variant. */
const smallWindow = {
  x: CENTER[0] - RADIUS - 24,
  y: CENTER[1] - RADIUS - 24,
  width: RADIUS * 2 + 48,
  height: RADIUS + RADIUS * qamariyaRings.hub + 48,
};

export function SeenEmblem({
  small = false,
  deferred = false,
  className,
}: {
  /** Only the window, tightly framed: for the door panel and the iris. */
  small?: boolean;
  deferred?: boolean;
  className?: string;
}) {
  return (
    <ArtFrame
      name="seen-emblem"
      layer="hero"
      rendering="lit"
      fixedDirection
      deferred={deferred}
      window={small ? smallWindow : undefined}
      className={className}
    >
      <ArtShapes shapes={shapes()} rendering="lit" />
    </ArtFrame>
  );
}
