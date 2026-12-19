import { line, type ArtShape } from "@/components/brand/art/kit";

import { paneGrid, paneHeight, SceneArt, type SceneProps } from "./parts";

// The ads scene (spec 0020.2, AC-S3): a lit pane on a stand, a billboard.
// The pane is a grid of glass split on the V's 35.7 degree edge, and it is
// the main shape.

const LEFT = 170;
const TOP = 110;
const WIDTH = 300;
const HEIGHT = paneHeight(WIDTH / 2, "a") * 2;
const GROUND = 430;

export function shapes(): ArtShape[] {
  const legs = [240, 400].map((x) =>
    line(
      [
        [x, TOP + HEIGHT],
        [x, GROUND],
      ],
      { stroke: "note", part: "stand", order: 0 },
    ),
  );
  return [
    ...legs,
    line(
      [
        [150, GROUND],
        [490, GROUND],
      ],
      { stroke: "note", part: "stand", order: 0 },
    ),
    ...paneGrid(
      [LEFT, TOP],
      WIDTH,
      2,
      2,
      "a",
      ["glass-2", "glass-1", "glass-3", "glass-5"],
      {
        stroke: "lead",
        part: "board",
        order: 1,
        main: true,
      },
    ),
  ];
}

export function AdsScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="ads"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
