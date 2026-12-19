import { atY, edge, meet } from "@/components/brand/art/geometry";
import {
  facet,
  leader,
  line,
  plate,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The support scene (spec 0020.2, AC-S3): a plate with a tool facet cut
// into it, inside a cycle line on the V's 63.3 and 112.4 degree edges, with
// a facet arrow showing the way round. The plate is the main plate.

const PLATE: ArtPoint = [320, 250];

/** The cycle: a six sided loop round the plate. */
function loop(): ArtPoint[] {
  const tl: ArtPoint = [210, 110];
  const tr: ArtPoint = [430, 110];
  const r = atY(tr, edge.d, 250);
  const br = atY(r, edge.c, 390);
  const l = atY(tl, edge.c, 250);
  const bl = atY(l, edge.d, 390);
  return [tl, tr, r, br, bl, l, tl];
}

export function shapes(): ArtShape[] {
  const toolTop: readonly [ArtPoint, ArtPoint] = [
    [288, 214],
    [352, 214],
  ];
  const toolTip = meet(toolTop[0], edge.b, toolTop[1], edge.e);
  const arrowTop: ArtPoint = [316, 98];
  const arrowBottom: ArtPoint = [316, 122];
  const points = loop();
  const right = points[2] ?? [0, 0];
  return [
    line(points, { part: "cycle", order: 0 }),
    facet(
      [arrowTop, arrowBottom, meet(arrowTop, edge.f, arrowBottom, edge.a)],
      {
        fill: "dark",
        part: "cycle",
        order: 1,
      },
    ),
    plate(PLATE, 240, 18, { part: "plate", order: 2, main: true }),
    facet([toolTop[0], toolTop[1], [toolTip[0], toolTip[1]]], {
      fill: "lead",
      stroke: "line",
      part: "tool",
      order: 3,
    }),
    leader([right, [right[0] + 24, right[1]]], { order: 4 }),
    leader([toolTop[0], [170, toolTop[0][1]]], { order: 4 }),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.support;
  const right = loop()[2] ?? [0, 0];
  return [
    { x: right[0] + 30, y: right[1] + 4, text: w.updates, side: "east" },
    { x: 164, y: 218, text: w.fixes, side: "west" },
  ];
}

export function SupportScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="support"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
