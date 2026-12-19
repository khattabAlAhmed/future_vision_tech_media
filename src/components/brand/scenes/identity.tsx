import {
  line,
  qamariya,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneProps } from "./parts";

// The brand identity scene (spec 0020.2, AC-S3): the qamariya split in two,
// its left half drawn as a guide in the note colour, its right half lit.
// The lit half is the main shape.

const CENTER: ArtPoint = [320, 330];
const RADIUS = 150;

export function shapes(): ArtShape[] {
  const whole = qamariya(CENTER, RADIUS);
  const isRight = (points: readonly ArtPoint[]) =>
    points.every(([x]) => x >= CENTER[0] - 0.5);
  const lit = whole.polys.filter((poly) => isRight(poly.points));
  const guide = whole.polys
    .filter((poly) => !isRight(poly.points))
    .map(({ points, closed }) => ({ points, closed, stroke: "note" as const }));
  const hub = whole.circles ?? [];
  return [
    {
      kind: "qamariya",
      polys: guide,
      circles: hub.map((c) => ({
        ...c,
        fill: undefined,
        stroke: "note" as const,
      })),
      part: "guide",
      order: 0,
    },
    {
      kind: "qamariya",
      polys: lit,
      circles: hub,
      part: "lit",
      order: 1,
      main: true,
    },
    line(
      [
        [130, CENTER[1]],
        [510, CENTER[1]],
      ],
      { stroke: "note", part: "sill", order: 2 },
    ),
  ];
}

export function IdentityScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="identity"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
