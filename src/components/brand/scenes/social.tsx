import { line, type ArtShape } from "@/components/brand/art/kit";

import { box, pane, paneHeight, SceneArt, type SceneProps } from "./parts";

// The social content scene (spec 0020.2, AC-S3): three square panes in a
// row like posts, the middle one lit, the others drawn in the note colour.
// The lit post is the main shape.

const SIZE = 120;
const TALL = paneHeight(SIZE, "b");
const TOP = 180;
const lefts = [110, 260, 410] as const;

export function shapes(): ArtShape[] {
  return [
    box([lefts[0], TOP], [lefts[0] + SIZE, TOP + TALL], {
      stroke: "note",
      part: "post",
      order: 0,
    }),
    box([lefts[2], TOP], [lefts[2] + SIZE, TOP + TALL], {
      stroke: "note",
      part: "post",
      order: 1,
    }),
    ...pane([lefts[1], TOP], SIZE, "b", ["glass-1", "glass-2"], {
      stroke: "lead",
      part: "lit",
      order: 2,
      main: true,
    }),
    ...lefts.map((x, i) =>
      line(
        [
          [x, TOP + TALL + 24],
          [x + (i === 1 ? SIZE : SIZE * 0.6), TOP + TALL + 24],
        ],
        { stroke: "note", part: "caption", order: 3 + i },
      ),
    ),
  ];
}

export function SocialScene({
  rendering = "lit",
  crop,
  deferred,
  className,
}: SceneProps) {
  return (
    <SceneArt
      name="social"
      shapes={shapes()}
      rendering={rendering}
      crop={crop}
      deferred={deferred}
      className={className}
    />
  );
}
