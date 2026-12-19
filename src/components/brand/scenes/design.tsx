import { atY, edge, go, meet } from "@/components/brand/art/geometry";
import {
  angleMark,
  facet,
  leader,
  line,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import {
  angleText,
  box,
  SceneArt,
  type SceneLabel,
  type SceneProps,
} from "./parts";

// The interface design scene (spec 0020.2, AC-S3): a frame with its guides,
// and a facet being placed by a pen line drawn on the V's 63.3 degree edge.
// The frame is the main shape.

const LEFT = 180;
const TOP = 110;
const RIGHT = 460;
const BOTTOM = 370;
const GUIDE_Y = 168;
const GUIDE_X = 256;

const base: readonly [ArtPoint, ArtPoint] = [
  [300, 320],
  [420, 320],
];

export function shapes(): ArtShape[] {
  const apex = meet(base[0], edge.b, base[1], edge.e);
  const penEnd = go(apex, edge.c, 120);
  return [
    box([LEFT, TOP], [RIGHT, BOTTOM], { part: "frame", order: 0, main: true }),
    line(
      [
        [LEFT, GUIDE_Y],
        [RIGHT, GUIDE_Y],
      ],
      { stroke: "note", part: "guide", order: 1 },
    ),
    line(
      [
        [GUIDE_X, TOP],
        [GUIDE_X, BOTTOM],
      ],
      { stroke: "note", part: "guide", order: 1 },
    ),
    facet([[LEFT, TOP], [LEFT, GUIDE_Y], atY([LEFT, TOP], edge.f, GUIDE_Y)], {
      fill: "dark",
      part: "frame",
      order: 2,
    }),
    facet([base[0], base[1], apex], { fill: "light", part: "facet", order: 3 }),
    line([apex, penEnd], { part: "pen", order: 4 }),
    angleMark(base[0], 0, edge.b, 40, { order: 5 }),
    leader(
      [
        [RIGHT, GUIDE_Y],
        [520, GUIDE_Y],
      ],
      { order: 6 },
    ),
    leader(
      [
        [LEFT, 250],
        [130, 250],
      ],
      { order: 6 },
    ),
    leader([base[1], [520, 320]], { order: 6 }),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.design;
  return [
    { x: 526, y: GUIDE_Y + 4, text: w.guide, side: "east" },
    { x: 124, y: 254, text: w.frame, side: "west" },
    { x: 526, y: 324, text: w.facet, side: "east" },
    { x: 292, y: 336, text: angleText(edge.b), side: "west", ltr: true },
  ];
}

export function DesignScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="design"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
