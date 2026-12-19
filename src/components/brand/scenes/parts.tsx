import { ArtFrame } from "@/components/brand/art/art-frame";
import { edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  line,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
  type ArtStroke,
} from "@/components/brand/art/kit";
import { ArtShapes, type Rendering } from "@/components/brand/art/render";
import type { Dictionary } from "@/lib/i18n/dictionary";

// Shared pieces for the service scenes (spec 0020.2, AC-S3): kit shapes
// that come up in more than one scene, and the one component every scene
// renders through, so each scene file only says what it draws.

type Edge = keyof typeof edge;

interface PartStyle {
  part?: string;
  order?: number;
  main?: boolean;
}

/**
 * An upright pane: an axis aligned box split along one diagonal into two
 * facets. The diagonal sets the height: rising edges (`a`, `b`, `c`) run
 * bottom left to top right, the others bottom right to top left.
 */
export function pane(
  [x, y]: ArtPoint,
  width: number,
  diagonal: Edge,
  fills: readonly [ArtFill, ArtFill],
  style: PartStyle & { stroke?: ArtStroke } = {},
): ArtShape[] {
  const angle = edge[diagonal];
  const rising = angle < 90;
  const slope = Math.abs(Math.tan((angle * Math.PI) / 180));
  const height = width * slope;
  const tl: ArtPoint = [x, y];
  const tr: ArtPoint = [x + width, y];
  const br: ArtPoint = [x + width, y + height];
  const bl: ArtPoint = [x, y + height];
  const [first, second] = rising
    ? ([
        [tl, tr, bl],
        [tr, br, bl],
      ] as const)
    : ([
        [tl, tr, br],
        [tl, br, bl],
      ] as const);
  const stroke = style.stroke ?? "line";
  return [
    facet(first, { ...style, fill: fills[0], stroke }),
    facet(second, { ...style, fill: fills[1], stroke }),
  ];
}

/** The height a pane of this width takes for this diagonal. */
export function paneHeight(width: number, diagonal: Edge): number {
  return width * Math.abs(Math.tan((edge[diagonal] * Math.PI) / 180));
}

/** A grid of panes, `columns` by `rows`, each split the same way. */
export function paneGrid(
  origin: ArtPoint,
  width: number,
  columns: number,
  rows: number,
  diagonal: Edge,
  fills: readonly ArtFill[],
  style: PartStyle & { stroke?: ArtStroke } = {},
): ArtShape[] {
  const cell = width / columns;
  const tall = paneHeight(cell, diagonal);
  return Array.from({ length: rows * columns }, (_, i) => {
    const col = i % columns;
    const row = Math.floor(i / columns);
    const pick = (k: number) => fills[(i * 2 + k) % fills.length] ?? "light";
    return pane(
      [origin[0] + col * cell, origin[1] + row * tall],
      cell,
      diagonal,
      [pick(0), pick(1)],
      { ...style, order: (style.order ?? 0) + i },
    );
  }).flat();
}

/** An upward triangle on a flat base, its sides on edges `c` and `d`. */
export function peak(
  [x, y]: ArtPoint,
  width: number,
  fill: ArtFill,
  style: PartStyle & { stroke?: ArtStroke } = {},
): ArtShape {
  const apex = meet([x, y], edge.c, [x + width, y], edge.d);
  return facet([[x, y], [x + width, y], apex], { ...style, fill });
}

/** A rectangle outline as closed linework. */
export function box(
  [x1, y1]: ArtPoint,
  [x2, y2]: ArtPoint,
  style: PartStyle & { stroke?: ArtStroke } = {},
): ArtShape {
  return line(
    [
      [x1, y1],
      [x2, y1],
      [x2, y2],
      [x1, y2],
      [x1, y1],
    ],
    { ...style, stroke: style.stroke ?? "line" },
  );
}

export interface SceneLabel {
  x: number;
  y: number;
  text: string;
  /** Which way the text runs from its point; `middle` stays centred. */
  side?: "west" | "east" | "middle";
  /** Angles and other Latin labels keep a left to right run. */
  ltr?: boolean;
}

export interface SceneProps {
  /** `dictionary.art`, in the page's language. */
  words: Dictionary["art"];
  rendering?: Rendering;
  crop?: boolean;
  deferred?: boolean;
  className?: string;
}

/** An angle label from the geometry, in Latin digits (spec 0020, AC-8). */
export const angleText = (degrees: number) => `${degrees.toFixed(1)}°`;

/** Every scene renders through this: its shapes, then its labels. */
export function SceneArt({
  name,
  shapes,
  labels = [],
  rendering,
  crop = false,
  deferred = false,
  className,
}: {
  name: string;
  shapes: readonly ArtShape[];
  labels?: readonly SceneLabel[];
  rendering: Rendering;
  crop?: boolean;
  deferred?: boolean;
  className?: string;
}) {
  return (
    <ArtFrame
      name={name}
      layer="scene"
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    >
      <ArtShapes shapes={shapes} rendering={rendering} />
      {labels.map((label) => (
        <text
          key={`${label.x},${label.y}`}
          className="art-label"
          x={Math.round(label.x)}
          y={Math.round(label.y)}
          {...(label.side === "middle"
            ? { textAnchor: "middle" }
            : label.side
              ? { "data-side": label.side }
              : {})}
          {...(label.ltr ? { direction: "ltr" } : {})}
        >
          {label.text}
        </text>
      ))}
    </ArtFrame>
  );
}
