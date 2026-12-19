import { edge, go } from "@/components/brand/art/geometry";
import {
  eye,
  leader,
  line,
  plate,
  plateCorners,
  type ArtPoint,
  type ArtShape,
} from "@/components/brand/art/kit";

import { SceneArt, type SceneLabel, type SceneProps } from "./parts";

// The AI agent scene (spec 0020.2, AC-S3): the logo's eye with three
// message plates around it, each joined to the ring along one of the V's
// own angles. The eye is the main shape.

const CENTER: ArtPoint = [320, 240];
const RING = 90;
const REACH = 230;
const WIDTH = 110;

/** The three messages, by the angle they leave the eye at. */
const messages = [
  { key: "ask", angle: edge.e, solid: false },
  { key: "answer", angle: edge.b, solid: true },
  { key: "task", angle: edge.f + 180, solid: false },
] as const;

const centerOf = (angle: number) => go(CENTER, angle, REACH);

export function shapes(): ArtShape[] {
  return [
    eye(CENTER, RING, { part: "eye", order: 0, main: true }),
    ...messages.flatMap(({ key, angle, solid }, i) => [
      line([go(CENTER, angle, RING + 10), go(CENTER, angle, REACH - 52)], {
        part: key,
        order: 1 + i,
      }),
      plate(centerOf(angle), WIDTH, 8, { solid, part: key, order: 2 + i }),
    ]),
    ...messages.map(({ angle }, i) => {
      const corners = plateCorners(centerOf(angle), WIDTH);
      const from = i === 0 ? corners.left : corners.right;
      return leader([from, [from[0] + (i === 0 ? -12 : 12), from[1]]], {
        order: 6,
      });
    }),
  ];
}

function labels(words: SceneProps["words"]): SceneLabel[] {
  const w = words.scenes.agent;
  return messages.map(({ key, angle }, i) => {
    const corners = plateCorners(centerOf(angle), WIDTH);
    const at = i === 0 ? corners.left : corners.right;
    return {
      x: at[0] + (i === 0 ? -18 : 18),
      y: at[1] + 4,
      text: w[key],
      side: i === 0 ? "west" : "east",
    };
  });
}

export function AgentScene({
  words,
  rendering = "drawn",
  ...rest
}: SceneProps) {
  return (
    <SceneArt
      name="agent"
      shapes={shapes()}
      labels={labels(words)}
      rendering={rendering}
      {...rest}
    />
  );
}
