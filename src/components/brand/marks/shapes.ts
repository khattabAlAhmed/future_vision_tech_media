// The marks (spec 0020.1, AC-K4): the small images in menus, labels and
// buttons, on a 48 unit grid (points between 2 and 46), a 2px screen stroke
// in currentColor and exactly one solid facet. Each service mark is the
// simplest outline of its scene (spec 0020.2, AC-S3). The family trait is
// the solid facet, most often a corner wedge whose long edge runs at 142.0
// degrees, the V's left wing underside. `marks.test.ts` checks every rule.

import { vCorners, vFacets } from "@/components/hero/v3d/geometry";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import {
  atX,
  atY,
  edge,
  go,
  meet,
  type GlyphPoint,
} from "@/components/brand/art/geometry";
import { eye, plateCorners, type ArtPoint } from "@/components/brand/art/kit";

export type DoorGlyph = "built" | "seen";
export type BrandGlyph =
  | "play"
  | "pause"
  | "quote"
  | "arrow"
  | "arrow-out"
  | "email"
  | "phone"
  | "chat";
/** The Gulf clients page topics (spec 0018), by their mark names. */
export type TopicGlyph =
  "contract" | "payment" | "meetings" | "reply" | "remote";
export type GlyphName = DoorGlyph | BrandGlyph | ServiceGlyph | TopicGlyph;

export interface MarkCircle {
  cx: number;
  cy: number;
  r: number;
}

/** The eye's pupil with its highlight cut out, as the one solid facet. */
export interface MarkPupil {
  pupil: MarkCircle;
  cut: MarkCircle;
}

export interface MarkShape {
  /** Closed outlines, stroked. */
  polygons?: readonly (readonly ArtPoint[])[];
  /** Open lines, stroked. */
  lines?: readonly (readonly ArtPoint[])[];
  /** The eye's ring, stroked: only in the eye marks. */
  ring?: MarkCircle;
  /** Exactly one solid facet, never stroked: a polygon, or the eye's pupil. */
  facet: readonly ArtPoint[] | MarkPupil;
}

export const MARK_GRID = 48;

/** Marks that point somewhere, so they mirror in RTL (spec 0020, AC-8). */
export const directionalGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>([
  "arrow",
  "arrow-out",
]);

/** Marks that show the eye, the only ones allowed circles (AC-K4). */
export const eyeGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>([
  "seen",
  "seo",
  "agent",
]);

/** Marks drawn straight from the logo, so they keep its inner edges. */
export const logoGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>([
  "built",
  "identity",
]);

const rect = (x1: number, y1: number, x2: number, y2: number): ArtPoint[] => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

const below = ([x, y]: ArtPoint, dy: number): ArtPoint => [x, y + dy];

/**
 * The family facet: a wedge in a lower left corner, `height` tall, whose
 * long edge runs at 142.0 degrees (the V's left wing underside).
 */
function wedge([x, y]: ArtPoint, height: number): ArtPoint[] {
  return [[x, y - height], [x, y], atY([x, y - height], edge.f, y)];
}

/** A lower right half square cut at 42.9 degrees (the right wing's top). */
function halfSquare([x, y]: ArtPoint, width: number): ArtPoint[] {
  return [[x, y], [x + width, y], atX([x, y], edge.b, x + width)];
}

/** The logo V mapped onto the grid (y flipped), `scale` grid units per logo unit. */
const fromLogo =
  (scale: number, cx: number, cy: number) =>
  ([x, y]: readonly [number, number]): ArtPoint => [
    cx + x * scale,
    cy - y * scale,
  ];

const vOutline = (map: (p: readonly [number, number]) => ArtPoint) =>
  [
    vCorners.leftTip,
    vCorners.leftBase,
    vCorners.point,
    vCorners.rightBase,
    vCorners.rightTip,
    vCorners.valley,
  ].map(map);

/** The eye at `center`, its ring `radius` wide, from the kit's eye. */
function eyeParts(
  center: ArtPoint,
  radius: number,
): Pick<MarkShape, "ring" | "facet"> {
  const [ring, pupil, cut] = eye(center, radius).circles ?? [];
  if (!ring || !pupil || !cut)
    throw new Error("The kit's eye has three circles");
  const plain = ({ cx, cy, r }: MarkCircle): MarkCircle => ({ cx, cy, r });
  return { ring: plain(ring), facet: { pupil: plain(pupil), cut: plain(cut) } };
}

// Doors.

/** The V's outline and its two inner edges, the left outer facet solid. */
function built(): MarkShape {
  const map = fromLogo(20, 24, 24);
  const c = vCorners;
  const leftOuter = vFacets[0]?.corners.map(map) ?? [];
  return {
    polygons: [vOutline(map)],
    lines: [[map(c.leftTip), map(c.point), map(c.rightTip)]],
    facet: leftOuter,
  };
}

function seen(): MarkShape {
  return eyeParts([24, 24], 17);
}

// Brand marks.

function play(): MarkShape {
  const top: ArtPoint = [15, 9];
  const bottom: ArtPoint = [15, 39];
  const tip = meet(top, edge.f, bottom, edge.a);
  return {
    polygons: [[top, bottom, tip]],
    facet: [bottom, tip, [15, tip[1]]],
  };
}

function pause(): MarkShape {
  return {
    polygons: [rect(13, 9, 20, 39), rect(28, 9, 35, 39)],
    facet: rect(13, 9, 20, 39),
  };
}

function quote(): MarkShape {
  const mark = (x: number) => {
    const corner: ArtPoint = [x + 13, 23];
    return {
      box: rect(x, 10, x + 13, 23),
      tail: [corner, go(corner, edge.c, -13)] as const,
    };
  };
  const first = mark(6);
  const second = mark(27);
  return {
    polygons: [first.box, second.box],
    lines: [first.tail, second.tail],
    facet: first.box,
  };
}

function arrow(): MarkShape {
  const tip: ArtPoint = [43, 24];
  const upper = go(tip, edge.e, 15);
  const lower = go(tip, edge.b, -15);
  return {
    lines: [
      [
        [5, 24],
        [upper[0], 24],
      ],
      [upper, tip, lower],
    ],
    facet: [tip, upper, [upper[0], 24]],
  };
}

function arrowOut(): MarkShape {
  const tip: ArtPoint = [40, 8];
  const foot = atX(tip, edge.b, 8);
  const inner: ArtPoint = [28, 8];
  return {
    lines: [
      [foot, tip],
      [[20, 8], tip, atY(tip, 90, 28)],
    ],
    facet: [inner, tip, atX(tip, edge.b, 28)],
  };
}

function email(): MarkShape {
  const flap = meet([5, 11], edge.f, [43, 11], edge.b);
  return {
    polygons: [rect(5, 11, 43, 37)],
    lines: [[[5, 11], flap, [43, 11]]],
    facet: [[5, 11], [43, 11], flap],
  };
}

function phone(): MarkShape {
  const bend: ArtPoint = [16, 18];
  const pad = atX(bend, edge.f, 30);
  const foot: ArtPoint = [28, 41];
  return {
    polygons: [
      [
        [6, 7],
        [16, 7],
        bend,
        pad,
        [41, pad[1]],
        [41, 41],
        foot,
        atX(foot, edge.f, 6),
      ],
    ],
    facet: rect(6, 7, 16, 18),
  };
}

/** A speech bubble with its tail, the tail solid. */
function bubble(): { outline: ArtPoint[]; tail: ArtPoint[] } {
  const foot: ArtPoint = [14, 42];
  const back = atY(foot, edge.b, 32);
  return {
    outline: [[5, 7], [43, 7], [43, 32], back, foot, [14, 32], [5, 32]],
    tail: [[14, 32], back, foot],
  };
}

function chat(): MarkShape {
  const { outline, tail } = bubble();
  return {
    polygons: [outline],
    lines: [
      [
        [12, 15],
        [36, 15],
      ],
      [
        [12, 24],
        [28, 24],
      ],
    ],
    facet: tail,
  };
}

// Built service marks: each is its scene's main plate or part.

/** The website scene's main plate, with the plate below it echoed. */
function web(): MarkShape {
  const { left, top, right, bottom } = plateCorners([24, 17.5], 40);
  const depth = 4;
  const echo = depth + 6;
  return {
    polygons: [
      [left, top, right, bottom],
      [left, bottom, below(bottom, depth), below(left, depth)],
      [bottom, right, below(right, depth), below(bottom, depth)],
    ],
    lines: [
      [top, bottom],
      [below(left, echo), below(bottom, echo), below(right, echo)],
    ],
    facet: [left, top, bottom],
  };
}

/** The upright phone plate, its side face solid, a screen sliding up. */
function mobile(): MarkShape {
  const front = rect(11, 14, 28, 44);
  const side = (p: ArtPoint) => go(p, edge.a, 9);
  return {
    polygons: [front, [[11, 14], side([11, 14]), side([28, 14]), [28, 14]]],
    lines: [
      [
        [16, 38],
        [23, 38],
      ],
    ],
    facet: [[28, 14], side([28, 14]), side([28, 44]), [28, 44]],
  };
}

/** The product box on its shelf, with a handle and a solid corner wedge. */
function store(): MarkShape {
  const apex = meet([17, 19], edge.c, [31, 19], edge.d);
  return {
    polygons: [rect(8, 19, 40, 42)],
    lines: [[[17, 19], apex, [31, 19]]],
    facet: wedge([8, 42], 11),
  };
}

/** A frame with a guide, and a facet being placed by a pen line. */
function design(): MarkShape {
  const apex = meet([18, 36], edge.b, [38, 36], edge.e);
  return {
    polygons: [rect(5, 7, 43, 41)],
    lines: [
      [
        [5, 16],
        [43, 16],
      ],
      [apex, go(apex, edge.c, 10)],
    ],
    facet: [[18, 36], [38, 36], apex],
  };
}

/** The eye's ring with two message plates, joined at the V's angles. */
function agent(): MarkShape {
  const center: ArtPoint = [17, 24];
  const parts = eyeParts(center, 11);
  const ring = parts.ring ?? { cx: 17, cy: 24, r: 11 };
  const polar = (degrees: number): ArtPoint => {
    const t = (degrees * Math.PI) / 180;
    return [ring.cx + ring.r * Math.cos(t), ring.cy - ring.r * Math.sin(t)];
  };
  const upper = polar(edge.b);
  const lower = polar(-(180 - edge.e));
  return {
    ...parts,
    polygons: [rect(32, 5, 44, 16), rect(32, 32, 44, 43)],
    lines: [
      [upper, atX(upper, edge.b, 32)],
      [lower, atX(lower, edge.e, 32)],
    ],
  };
}

/** Four linked plates in a grid, one cut solid. */
function system(): MarkShape {
  return {
    polygons: [
      rect(5, 5, 18, 18),
      rect(30, 5, 43, 18),
      rect(5, 30, 18, 43),
      rect(30, 30, 43, 43),
    ],
    lines: [
      [
        [18, 11.5],
        [30, 11.5],
      ],
      [
        [11.5, 18],
        [11.5, 30],
      ],
      [
        [36.5, 18],
        [36.5, 30],
      ],
      [
        [18, 36.5],
        [30, 36.5],
      ],
    ],
    facet: halfSquare([30, 43], 13),
  };
}

/** Two plates joined by a bridge of facets. */
function integration(): MarkShape {
  const apex = meet([16, 31], edge.b, [32, 31], edge.e);
  return {
    polygons: [rect(4, 15, 16, 33), rect(32, 15, 44, 33)],
    lines: [
      [
        [16, 19],
        [32, 19],
      ],
    ],
    facet: [[16, 31], [32, 31], apex],
  };
}

/** The eye's pupil as a lens over three text lines, the top one longest. */
function seo(): MarkShape {
  const center: ArtPoint = [29, 29];
  const radius = 10;
  const parts = eyeParts(center, radius);
  const rim = go(center, edge.f, -radius);
  return {
    ...parts,
    lines: [
      [
        [4, 8],
        [40, 8],
      ],
      [
        [4, 18],
        [20, 18],
      ],
      [
        [4, 28],
        [15, 28],
      ],
      [rim, go(rim, edge.f, -8)],
    ],
  };
}

/** Three server plates, each with an indicator, the top one lit. */
function hosting(): MarkShape {
  const plates = [4, 19, 34].map((y) => rect(5, y, 43, y + 10));
  return {
    polygons: plates,
    lines: [4, 19, 34].map((y): ArtPoint[] => [
      [10, y + 5],
      [18, y + 5],
    ]),
    facet: [[33, 11], [39, 11], atX([33, 11], edge.b, 39)],
  };
}

/** A tool plate (a nut) seen from the side, its top face solid. */
function support(): MarkShape {
  const topStart: ArtPoint = [17, 8];
  const topEnd: ArtPoint = [31, 8];
  const end = atY(topEnd, edge.d, 24);
  const start = atY(topStart, edge.c, 24);
  const nut = [
    topStart,
    topEnd,
    end,
    atY(end, edge.c, 40),
    atY(start, edge.d, 40),
    start,
  ];
  return {
    polygons: [nut],
    lines: [[start, end]],
    facet: [topStart, topEnd, end, start],
  };
}

// Seen service marks.

/** The V inside a frame, its left outer facet solid. */
function identity(): MarkShape {
  const map = fromLogo(15, 24, 25);
  return {
    polygons: [rect(4, 4, 44, 44), vOutline(map)],
    facet: vFacets[0]?.corners.map(map) ?? [],
  };
}

/** A letterboxed screen with a solid play facet. */
function film(): MarkShape {
  const top: ArtPoint = [20, 17];
  const bottom: ArtPoint = [20, 31];
  return {
    polygons: [rect(4, 9, 44, 39)],
    lines: [
      [
        [4, 13],
        [44, 13],
      ],
      [
        [4, 35],
        [44, 35],
      ],
    ],
    facet: [top, bottom, meet(top, edge.f, bottom, edge.a)],
  };
}

/** One pane in three steps, growing along the V's angles, the last solid. */
function motion(): MarkShape {
  const pane = (x: number, y: number, width: number): ArtPoint[] => [
    [x, y],
    [x + width, y],
    meet([x, y], edge.c, [x + width, y], edge.d),
  ];
  return {
    polygons: [pane(4, 43, 9), pane(16, 33, 11)],
    facet: pane(30, 22, 14),
  };
}

/** Three square panes like posts in a row, the middle one lit. */
function social(): MarkShape {
  return {
    polygons: [rect(3, 18, 15, 30), rect(18, 18, 30, 30), rect(33, 18, 45, 30)],
    lines: [
      [
        [3, 36],
        [45, 36],
      ],
    ],
    facet: halfSquare([18, 30], 12),
  };
}

/** A lit pane on a stand: a billboard. */
function ads(): MarkShape {
  return {
    polygons: [rect(5, 6, 43, 29)],
    lines: [
      [
        [16, 29],
        [16, 43],
      ],
      [
        [32, 29],
        [32, 43],
      ],
      [
        [10, 43],
        [38, 43],
      ],
    ],
    facet: wedge([5, 29], 12),
  };
}

/** Lines of text with one solid quote facet. */
function writing(): MarkShape {
  const corner: ArtPoint = [44, 6];
  return {
    lines: [
      [
        [4, 12],
        [28, 12],
      ],
      [
        [4, 22],
        [28, 22],
      ],
      [
        [4, 32],
        [22, 32],
      ],
      [
        [4, 42],
        [34, 42],
      ],
    ],
    facet: [[35, 6], corner, atX(corner, edge.c, 35)],
  };
}

// Gulf topic marks (spec 0018, spec 0020.1 AC-K4).

/** A page with a folded corner, the fold solid. */
function contract(): MarkShape {
  const foldTop: ArtPoint = [29, 4];
  const foldSide = atX(foldTop, edge.f, 39);
  return {
    polygons: [[[9, 4], foldTop, foldSide, [39, 44], [9, 44]]],
    lines: [
      [
        [15, 22],
        [33, 22],
      ],
      [
        [15, 30],
        [33, 30],
      ],
      [
        [15, 38],
        [26, 38],
      ],
    ],
    facet: [foldTop, [29, foldSide[1]], foldSide],
  };
}

/** A bank card: its stripe and one solid corner. */
function payment(): MarkShape {
  return {
    polygons: [rect(4, 10, 44, 38)],
    lines: [
      [
        [4, 18],
        [44, 18],
      ],
      [
        [10, 30],
        [22, 30],
      ],
    ],
    facet: halfSquare([30, 33], 9),
  };
}

/** A calendar page with a check, its corner solid. */
function meetings(): MarkShape {
  const start: ArtPoint = [16, 28];
  const turn = go(start, edge.f, -7);
  return {
    polygons: [rect(6, 10, 42, 42)],
    lines: [
      [
        [6, 19],
        [42, 19],
      ],
      [
        [14, 5],
        [14, 14],
      ],
      [
        [34, 5],
        [34, 14],
      ],
      [start, turn, go(turn, edge.b, 15)],
    ],
    facet: wedge([6, 19], 9),
  };
}

/** A speech bubble holding clock hands: how fast a reply comes. */
function reply(): MarkShape {
  const { outline, tail } = bubble();
  return {
    polygons: [outline],
    lines: [
      [
        [24, 12],
        [24, 21],
        [33, 21],
      ],
    ],
    facet: tail,
  };
}

/** Two screens far apart, joined by one line: remote work. */
function remote(): MarkShape {
  const from: ArtPoint = [18, 30];
  return {
    polygons: [rect(4, 30, 18, 42), rect(30, 6, 44, 20)],
    lines: [[from, atX(from, edge.b, 30)]],
    facet: [[30, 20], [44, 20], atX([30, 20], edge.a, 44)],
  };
}

export const markShapes: Readonly<Record<GlyphName, MarkShape>> = {
  built: built(),
  seen: seen(),
  play: play(),
  pause: pause(),
  quote: quote(),
  arrow: arrow(),
  "arrow-out": arrowOut(),
  email: email(),
  phone: phone(),
  chat: chat(),
  web: web(),
  mobile: mobile(),
  store: store(),
  design: design(),
  agent: agent(),
  system: system(),
  integration: integration(),
  seo: seo(),
  hosting: hosting(),
  support: support(),
  identity: identity(),
  film: film(),
  motion: motion(),
  social: social(),
  ads: ads(),
  writing: writing(),
  contract: contract(),
  payment: payment(),
  meetings: meetings(),
  reply: reply(),
  remote: remote(),
};

export const glyphNames = Object.keys(markShapes) as GlyphName[];

/** Whether a mark's facet is the eye's pupil rather than a polygon. */
export function isPupil(facet: MarkShape["facet"]): facet is MarkPupil {
  return !Array.isArray(facet);
}

export type { GlyphPoint };
