import { vCorners, vEye } from "@/components/hero/v3d/geometry";

import { band, disc, endAtLine, polar, ringPiece, type XY } from "./draw";
import { logoV, pupil } from "./draw-logo";

// The state icons (spec 0021.2, AC-I8), cut like the rest of the family on
// the same 24 grid. The form's states and the loader are the logo's V, at
// its true geometry: its four facets light in turn while a request is on its
// way, its eye lands when it arrives, and one facet lies out of place when
// it fails. The assistant is the eye of the `agent` icon, in four moods.
// Each part is its own shape, so state-icons.css can move it.

export const stateIconNames = [
  "sending",
  "sent",
  "failed",
  "loader",
  "assistant-idle",
  "assistant-listening",
  "assistant-thinking",
  "assistant-speaking",
] as const;

export type StateIconName = (typeof stateIconNames)[number];

export interface StatePart {
  /** What the part is, for its motion. */
  part: string;
  tone: "face" | "shade" | "accent";
  d: string;
  /** Its place in the order the parts light, from 0. */
  order?: number;
}

const facetNames = [
  "leftOuter",
  "leftInner",
  "rightInner",
  "rightOuter",
] as const;

/** The V's four facets in the logo's order: lit, turned, lit, turned. */
const facets = (center: XY, half: number): StatePart[] => {
  const v = logoV(center, half);
  return facetNames.map((name, order) => ({
    part: `facet-${order}`,
    tone: order % 2 === 0 ? "face" : "shade",
    d: v.facet(name),
    order,
  }));
};

const V: readonly [XY, number] = [[12, 14], 10.2];
const v = logoV(...V);
const eyeAt = v.at([vEye.ring.cx, vEye.ring.cy + 0.06]);
const pupilAt = v.at([vEye.pupil.cx, vEye.pupil.cy]);
const [INNER, OUTER] = [5.6, 7.6];
const valley = v.at(vCorners.valley);

/** Where the eye waits while the request is on its way. */
export const eyeAway: XY = [3.4, -5.4];
/** How far the fourth facet has fallen when sending failed. */
export const facetFallen: XY = [2.4, 2.6];

const failedV: readonly [XY, number] = [[10.6, 10.6], 9];

// The orb keeps one size and one place in every mood, so the face never jumps.
const ORB: XY = [12, 12];
const orb = (): StatePart[] => [
  { part: "orb", tone: "face", d: ringPiece(ORB, 4.7, 7, 120, 300) },
  { part: "orb", tone: "shade", d: ringPiece(ORB, 4.7, 7, 300, 480) },
];
const look: StatePart = { part: "pupil", tone: "accent", d: pupil(ORB, 3.3) };
const at = (r: number, degrees: number) =>
  polar(ORB, r, degrees)
    .map((x) => x.toFixed(2))
    .join(" ");
/** The orb while it speaks: a tail grows from its rim, as on a speech mark. */
const speakingOrb = (): StatePart[] => [
  {
    part: "orb",
    tone: "face",
    d: `M${at(7, 172)}A7 7 0 0 1 ${at(7, 300)}L${at(4.7, 300)}A4.7 4.7 0 0 0 ${at(4.7, 120)}L${at(7, 120)}L2.2 21.8Z`,
  },
  ...orb().slice(1),
];
const outer = (from: number, to: number) => ringPiece(ORB, 8.4, 10.4, from, to);

export const stateShapes: Readonly<
  Record<StateIconName, readonly StatePart[]>
> = {
  sending: [
    ...facets(...V),
    {
      part: "eye",
      tone: "accent",
      d: disc(pupilAt[0] + eyeAway[0], pupilAt[1] + eyeAway[1], 2),
    },
  ],
  sent: [
    ...facets(...V),
    {
      part: "window",
      tone: "face",
      d: band(
        eyeAt,
        INNER,
        OUTER,
        endAtLine(eyeAt, INNER, OUTER, valley, v.at(vCorners.leftTip), 1.3),
        endAtLine(eyeAt, INNER, OUTER, valley, v.at(vCorners.rightTip), 1.3),
      ),
    },
    { part: "eye", tone: "accent", d: pupil(pupilAt, 2.6) },
  ],
  failed: facets(...failedV).map((facet, i) =>
    i === 3
      ? {
          ...facet,
          tone: "accent",
          d: logoV(
            [failedV[0][0] + facetFallen[0], failedV[0][1] + facetFallen[1]],
            failedV[1],
          ).facet("rightOuter"),
        }
      : facet,
  ),
  loader: facets([12, 12], 10.4),
  "assistant-idle": [...orb(), look],
  "assistant-listening": [
    ...orb(),
    look,
    { part: "ear", tone: "face", d: outer(140, 220) },
    { part: "ear", tone: "shade", d: outer(-40, 40) },
  ],
  "assistant-thinking": [
    ...orb(),
    look,
    { part: "orbit", tone: "face", d: outer(205, 265) },
    { part: "orbit", tone: "shade", d: outer(290, 330) },
    { part: "orbit", tone: "shade", d: outer(355, 375) },
  ],
  "assistant-speaking": [
    ...speakingOrb(),
    { part: "pupil", tone: "accent", d: disc(...ORB, 3.3) },
  ],
};
