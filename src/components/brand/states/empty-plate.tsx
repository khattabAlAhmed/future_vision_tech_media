import { ArtFrame } from "@/components/brand/art/art-frame";
import {
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";
import { ArtShapes } from "@/components/brand/art/render";

import type { StateArtProps } from "./parts";

// The empty state (spec 0020.4, AC-Y2): a dashed plate, the place where a
// project would sit, over the solid plate that is still there. Drawn on the
// scene board and shown at 160 by 120. Nothing moves beyond the entrance.

const WIDTH = 480;
const BASE: ArtPoint = [320, 268];
const SLOT: ArtPoint = [320, 200];

export function shapes(): ArtShape[] {
  const { left, top, right, bottom } = plateCorners(SLOT, WIDTH);
  return [
    plate(BASE, WIDTH, 24, { part: "base", order: 0 }),
    {
      kind: "plate",
      polys: [
        {
          points: [left, top, right, bottom],
          closed: true,
          fill: "lead",
          stroke: "line",
        },
      ],
      part: "slot",
      order: 2,
    },
  ];
}

export function EmptyPlate({ rendering = "drawn", className }: StateArtProps) {
  return (
    <ArtFrame
      name="empty-plate"
      layer="scene"
      rendering={rendering}
      className={className ?? "max-w-40"}
    >
      <ArtShapes shapes={shapes()} rendering={rendering} />
    </ArtFrame>
  );
}
