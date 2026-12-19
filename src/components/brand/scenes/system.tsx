import {
  line,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The business system scene (spec 0020.2, AC-S3): four plates in a grid,
// each link labelled with a word (data, users, reports, alerts). The first
// plate is solid and is the main plate; all four sit inside the card crop.

const WIDTH = 120;
const THICKNESS = 10;
const centers: readonly ArtPoint[] = [
  [230, 170],
  [410, 170],
  [230, 330],
  [410, 330],
];

const corners = centers.map((c) => plateCorners(c, WIDTH));

/** The four links: top, bottom, left, right. */
function links(): [ArtPoint, ArtPoint][] {
  const [tl, tr, bl, br] = corners as [
    (typeof corners)[number],
    (typeof corners)[number],
    (typeof corners)[number],
    (typeof corners)[number],
  ];
  const across = (a: ArtPoint, bx: number): [ArtPoint, ArtPoint] => [
    a,
    [bx, a[1]],
  ];
  const down = (a: ArtPoint, by: number): [ArtPoint, ArtPoint] => [
    [a[0], a[1] + THICKNESS],
    [a[0], by],
  ];
  return [
    across(tl.right, tr.left[0]),
    across(bl.right, br.left[0]),
    down(tl.bottom, bl.top[1]),
    down(tr.bottom, br.top[1]),
  ];
}

export function shapes(): ArtShape[] {
  return [
    ...centers.map((center, i) =>
      plate(center, WIDTH, THICKNESS, {
        solid: i === 0,
        part: `plate-${i}`,
        order: i,
        main: i === 0,
      }),
    ),
    ...links().map((points, i) => line(points, { part: "link", order: 4 + i })),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.system;
  const [top, bottom, left, right] = links() as [
    [ArtPoint, ArtPoint],
    [ArtPoint, ArtPoint],
    [ArtPoint, ArtPoint],
    [ArtPoint, ArtPoint],
  ];
  const mid = ([a, b]: [ArtPoint, ArtPoint]): ArtPoint => [
    (a[0] + b[0]) / 2,
    (a[1] + b[1]) / 2,
  ];
  return [
    { x: mid(top)[0], y: mid(top)[1] - 12, text: w.data, side: "middle" },
    {
      x: mid(bottom)[0],
      y: mid(bottom)[1] + 24,
      text: w.users,
      side: "middle",
    },
    {
      x: mid(left)[0] - 12,
      y: mid(left)[1] + 4,
      text: w.reports,
      side: "west",
    },
    {
      x: mid(right)[0] + 12,
      y: mid(right)[1] + 4,
      text: w.alerts,
      side: "east",
    },
  ];
}

export function SystemScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="system"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
