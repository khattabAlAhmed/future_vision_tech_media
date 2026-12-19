import { edge, go, meet } from "@/components/brand/art/geometry";
import {
  facet,
  line,
  type ArtFill,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneProps } from "./parts";

// The motion graphics scene (spec 0020.2, AC-S3): one pane shown in three
// steps, growing along a path on the V's 35.7 and 42.9 degree edges. Each
// step is a peak split upright into two lit facets. The middle step is the
// main shape.

const start: ArtPoint = [180, 380];
const second = go(start, edge.a, 170);
const third = go(second, edge.b, 170);

const steps: readonly {
  at: ArtPoint;
  width: number;
  fills: [ArtFill, ArtFill];
}[] = [
  { at: start, width: 60, fills: ["glass-4", "glass-3"] },
  { at: second, width: 92, fills: ["glass-1", "glass-2"] },
  { at: third, width: 140, fills: ["glass-2", "glass-5"] },
];

/** A peak centred on `at`, split by the upright from its apex. */
function step(
  at: ArtPoint,
  width: number,
  fills: [ArtFill, ArtFill],
  i: number,
): ArtShape[] {
  const height =
    width /
    (1 / Math.tan((edge.c * Math.PI) / 180) +
      1 / Math.tan(((180 - edge.d) * Math.PI) / 180));
  const baseY = at[1] + height / 3;
  const left: ArtPoint = [at[0] - width / 2, baseY];
  const right: ArtPoint = [at[0] + width / 2, baseY];
  const apex = meet(left, edge.c, right, edge.d);
  const foot: ArtPoint = [apex[0], baseY];
  const style = {
    stroke: "lead" as const,
    part: `step-${i}`,
    order: 1 + i,
    main: i === 1,
  };
  return [
    facet([left, foot, apex], { ...style, fill: fills[0] }),
    facet([foot, right, apex], { ...style, fill: fills[1] }),
  ];
}

export function shapes(): ArtShape[] {
  return [
    line([start, second, third], { stroke: "note", part: "path", order: 0 }),
    ...steps.flatMap(({ at, width, fills }, i) => step(at, width, fills, i)),
  ];
}

export function MotionScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="motion"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
