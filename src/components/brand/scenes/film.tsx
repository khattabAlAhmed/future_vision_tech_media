import { edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  line,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { paneGrid, paneHeight, SceneArt, type SceneProps } from "./parts";

// The film scene (spec 0020.2, AC-S3): a letterboxed screen, the picture a
// grid of lit panes split on the V's 35.7 degree edge, with a paper play
// facet over it. The screen is the main shape.

const LEFT = 180;
const TOP = 140;
const WIDTH = 280;
const HEIGHT = paneHeight(WIDTH / 2, "a") * 2;

export function shapes(): ArtShape[] {
  const top: ArtPoint = [300, TOP + HEIGHT / 2 - 40];
  const bottom: ArtPoint = [300, TOP + HEIGHT / 2 + 40];
  return [
    line(
      [
        [120, TOP - 20],
        [520, TOP - 20],
      ],
      { stroke: "note", part: "letterbox", order: 0 },
    ),
    line(
      [
        [120, TOP + HEIGHT + 20],
        [520, TOP + HEIGHT + 20],
      ],
      { stroke: "note", part: "letterbox", order: 0 },
    ),
    ...paneGrid(
      [LEFT, TOP],
      WIDTH,
      2,
      2,
      "a",
      ["glass-4", "glass-3", "glass-1", "glass-2"],
      {
        stroke: "lead",
        part: "screen",
        order: 1,
        main: true,
      },
    ),
    facet([top, bottom, meet(top, edge.f, bottom, edge.a)], {
      fill: "glass-5",
      stroke: "lead",
      part: "play",
      order: 6,
    }),
  ];
}

export function FilmScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="film"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
