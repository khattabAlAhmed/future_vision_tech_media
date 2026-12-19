import { edge, go } from "@/components/brand/art/geometry";
import {
  eye,
  facet,
  leader,
  line,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The search visibility scene (spec 0020.2, AC-S3): the eye's pupil as a
// lens over three lines of text, the top one highlighted. No rising bars,
// so nothing implies a ranking result. The lens is the main shape.

const HEIGHT = 28;
const SLANT = HEIGHT / Math.tan((edge.c * Math.PI) / 180);
const PEAK_RIGHT = HEIGHT / Math.tan(((180 - edge.d) * Math.PI) / 180);
const STEP = SLANT + PEAK_RIGHT;

const bars = [
  { x: 190, y: 150, steps: 11 },
  { x: 190, y: 220, steps: 8 },
  { x: 190, y: 290, steps: 6 },
] as const;

const LENS: ArtPoint = [404, 176];
const RING = 72;

/** A text line: a band whose ends run on the V's 63.3 degree edge. */
function band(x: number, y: number, steps: number): ArtPoint[] {
  const width = steps * STEP;
  return [
    [x, y],
    [x + width, y],
    [x + width - SLANT, y + HEIGHT],
    [x - SLANT, y + HEIGHT],
    [x, y],
  ];
}

/** The highlighted line, filled with peaks and valleys on edges c and d. */
function highlight(x: number, y: number, steps: number): ArtShape[] {
  const bottom = y + HEIGHT;
  const top = (k: number): ArtPoint => [x + k * STEP, y];
  const foot = (k: number): ArtPoint => [x - SLANT + k * STEP, bottom];
  return Array.from({ length: steps }, (_, k) => [
    facet([foot(k), foot(k + 1), top(k)], {
      fill: k % 2 ? "dark" : "light",
      part: "page",
      order: 1 + k,
    }),
    facet([top(k), top(k + 1), foot(k + 1)], {
      fill: k % 2 ? "light" : "dark",
      part: "page",
      order: 1 + k,
    }),
  ]).flat();
}

export function shapes(): ArtShape[] {
  const rim = go(LENS, edge.f, -RING);
  const [first] = bars;
  return [
    ...bars.map(({ x, y, steps }, i) =>
      line(band(x, y, steps), { part: "page", order: i }),
    ),
    ...highlight(first.x, first.y, first.steps),
    eye(LENS, RING, { part: "lens", order: 12, main: true }),
    line([rim, go(rim, edge.f, -70)], { part: "lens", order: 13 }),
    leader(
      [
        [first.x - SLANT, first.y + HEIGHT / 2],
        [130, first.y + HEIGHT / 2],
      ],
      {
        order: 14,
      },
    ),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.seo;
  const end = go(go(LENS, edge.f, -RING), edge.f, -70);
  const [first] = bars;
  return [
    { x: 124, y: first.y + HEIGHT / 2 + 4, text: w.page, side: "west" },
    { x: end[0] + 10, y: end[1] + 16, text: w.search, side: "east" },
  ];
}

export function SeoScene({ words, rendering = "drawn", ...rest }: SceneProps) {
  return (
    <SceneArt
      name="seo"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
