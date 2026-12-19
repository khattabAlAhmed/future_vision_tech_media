import { edge, go } from "@/components/brand/art/geometry";
import {
  angleMark,
  dimension,
  leader,
  line,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import {
  angleText,
  pane,
  paneHeight,
  SceneArt,
  type SceneLabel,
  type SceneProps,
} from "./parts";

// The mobile app scene (spec 0020.2, AC-S3): an upright phone plate, its
// front split on the V's 63.3 degree edge, with two screen plates sliding
// up out of it. The phone is the main plate, inside the card crop.

const X = 250;
const Y = 180;
const W = 100;
const H = paneHeight(W, "c");
const DEPTH = 24;

const screens: readonly [ArtPoint, number][] = [
  [[300, 142], 150],
  [[300, 98], 118],
];

export function shapes(): ArtShape[] {
  const back = (p: ArtPoint) => go(p, edge.a, DEPTH);
  const tr: ArtPoint = [X + W, Y];
  const br: ArtPoint = [X + W, Y + H];
  return [
    ...pane([X, Y], W, "c", ["light", "dark"], {
      part: "phone",
      order: 0,
      main: true,
    }),
    line([tr, back(tr), back(br), br], { part: "phone", order: 1 }),
    line([[X, Y], back([X, Y]), back(tr)], { part: "phone", order: 1 }),
    line(
      [
        [X + 38, Y + H - 16],
        [X + 62, Y + H - 16],
      ],
      { stroke: "lead", part: "phone", order: 2 },
    ),
    ...screens.map(([center, width], i) =>
      plate(center, width, 8, {
        solid: i === 1,
        part: `screen-${i}`,
        order: 3 + i,
      }),
    ),
    dimension([X + W + 50, Y], [X + W + 50, Y + H], 6, { order: 6 }),
    leader([br, [X + W + 60, Y + H]], { order: 6 }),
    leader([tr, [X + W + 60, Y]], { order: 6 }),
    angleMark([X, Y + H], 0, edge.c, 40, { order: 7 }),
    leader(
      [
        [X, Y + H / 2],
        [X - 46, Y + H / 2],
      ],
      { order: 7 },
    ),
    leader([plateCorners(...screens[0]!).left, [178, 142]], { order: 7 }),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.mobile;
  return [
    { x: X - 52, y: Y + H / 2 + 4, text: w.app, side: "west" },
    { x: 172, y: 146, text: w.screens, side: "west" },
    {
      x: X - 10,
      y: Y + H + 4,
      text: angleText(edge.c),
      side: "west",
      ltr: true,
    },
  ];
}

export function MobileScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="mobile"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
