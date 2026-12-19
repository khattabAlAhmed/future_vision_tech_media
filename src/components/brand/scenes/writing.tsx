import { atX, edge } from "@/components/brand/art/geometry";
import {
  facet,
  line,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneProps } from "./parts";

// The writing scene (spec 0020.2, AC-S3): lines of text with one lit quote
// facet, two glass ticks on the V's 63.3 degree edge. The quote is the
// main shape.

const lines = [
  [140, 390],
  [140, 300],
  [140, 330],
  [140, 280],
  [140, 360],
] as const;

/** A quote tick: its top edge level, its long edge on edge c. */
function tick(
  x: number,
  y: number,
  width: number,
): [ArtPoint, ArtPoint, ArtPoint] {
  const corner: ArtPoint = [x + width, y];
  return [[x, y], corner, atX(corner, edge.c, x)];
}

export function shapes(): ArtShape[] {
  return [
    ...lines.map(([x1, x2], i) =>
      line(
        [
          [x1, 220 + i * 40],
          [x2, 220 + i * 40],
        ],
        { stroke: "note", part: "text", order: i },
      ),
    ),
    facet(tick(380, 100, 44), {
      fill: "glass-2",
      stroke: "lead",
      part: "quote",
      order: 5,
      main: true,
    }),
    facet(tick(432, 100, 44), {
      fill: "glass-1",
      stroke: "lead",
      part: "quote",
      order: 6,
      main: true,
    }),
  ];
}

export function WritingScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="writing"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
