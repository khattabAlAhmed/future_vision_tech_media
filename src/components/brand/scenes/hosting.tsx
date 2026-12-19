import { edge, go } from "@/components/brand/art/geometry";
import {
  facet,
  leader,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The hosting scene (spec 0020.2, AC-S3): three server plates in a stack,
// each with one lit indicator facet on its side. No figures and no uptime
// claim. The middle plate is the main plate.

const WIDTH = 260;
const THICKNESS = 40;
const keys = ["site", "data", "backups"] as const;
const centers: readonly ArtPoint[] = [
  [320, 150],
  [320, 240],
  [320, 330],
];

/** A lit indicator on a plate's right side face, near its right corner. */
function indicator(center: ArtPoint, order: number): ArtShape {
  const { bottom, right } = plateCorners(center, WIDTH);
  const along = Math.hypot(right[0] - bottom[0], right[1] - bottom[1]);
  const at = go(bottom, edge.a, along * 0.62);
  const p0: ArtPoint = [at[0], at[1] + 10];
  const size = 18;
  return facet([p0, go(p0, edge.a, size), [p0[0], p0[1] + size * 1.0335]], {
    fill: "light",
    part: "indicator",
    order,
  });
}

export function shapes(): ArtShape[] {
  const stack = [2, 1, 0].flatMap((i) => {
    const center = centers[i] ?? [320, 240];
    return [
      plate(center, WIDTH, THICKNESS, {
        solid: false,
        part: keys[i],
        order: 2 - i,
        main: i === 1,
      }),
      indicator(center, 4 + i),
    ];
  });
  const leaders = centers.map((center, i) => {
    const { right } = plateCorners(center, WIDTH);
    return leader([right, [right[0] + 30, right[1]]], { order: 7 + i });
  });
  return [...stack, ...leaders];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.hosting;
  return centers.map((center, i) => {
    const { right } = plateCorners(center, WIDTH);
    return {
      x: right[0] + 36,
      y: right[1] + 4,
      text: w[keys[i] ?? "site"],
      side: "east",
    };
  });
}

export function HostingScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="hosting"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
