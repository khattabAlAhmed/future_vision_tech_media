import { edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  leader,
  line,
  plate,
  plateCorners,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { peak, SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The integration scene (spec 0020.2, AC-S3): two plates joined by a bridge
// of facets, peaks and their inverted neighbours on the V's 63.3 and 112.4
// degree edges. The bridge is the main shape.

const WIDTH = 170;
const left = { center: [170, 250] as ArtPoint };
const right = { center: [470, 250] as ArtPoint };
const SPANS = 3;
const BASE_Y = 262;

function bridge(): ArtShape[] {
  const from = plateCorners(left.center, WIDTH).right[0];
  const to = plateCorners(right.center, WIDTH).left[0];
  const span = (to - from) / SPANS;
  const fills: ArtFill[] = ["light", "dark"];
  const apexOf = (k: number) =>
    meet(
      [from + k * span, BASE_Y],
      edge.c,
      [from + (k + 1) * span, BASE_Y],
      edge.d,
    );
  const peaks = Array.from({ length: SPANS }, (_, k) =>
    peak([from + k * span, BASE_Y], span, fills[k % 2] ?? "light", {
      part: "bridge",
      order: 2 + k,
      main: true,
      stroke: "line",
    }),
  );
  const valleys = Array.from({ length: SPANS - 1 }, (_, k) =>
    facet([apexOf(k), apexOf(k + 1), [from + (k + 1) * span, BASE_Y]], {
      fill: fills[(k + 1) % 2],
      stroke: "line",
      part: "bridge",
      order: 2 + k,
      main: true,
    }),
  );
  return [
    ...peaks,
    ...valleys,
    line([apexOf(0), apexOf(SPANS - 1)], { part: "bridge", order: 5 }),
  ];
}

export function shapes(): ArtShape[] {
  const l = plateCorners(left.center, WIDTH);
  const r = plateCorners(right.center, WIDTH);
  return [
    plate(left.center, WIDTH, 16, { part: "yours", order: 0 }),
    plate(right.center, WIDTH, 16, { solid: false, part: "theirs", order: 1 }),
    ...bridge(),
    leader(
      [
        [l.bottom[0], l.bottom[1] + 16],
        [l.bottom[0], 400],
      ],
      { order: 6 },
    ),
    leader(
      [
        [r.bottom[0], r.bottom[1] + 16],
        [r.bottom[0], 400],
      ],
      { order: 6 },
    ),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.integration;
  const l = plateCorners(left.center, WIDTH);
  const r = plateCorners(right.center, WIDTH);
  return [
    { x: l.bottom[0], y: 420, text: w.yours, side: "middle" },
    { x: r.bottom[0], y: 420, text: w.theirs, side: "middle" },
    { x: 320, y: 196, text: w.link, side: "middle" },
  ];
}

export function IntegrationScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="integration"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
