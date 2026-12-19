// The brand glyph set (spec 0019.2, AC-G2), drawn on a 24 by 24 grid (y
// down) with the helpers in ./geometry, so every straight line is
// horizontal, vertical or one of the V's six outline edge angles (AC-G1).
// Circles appear only where the logo has them: the eye. `glyphs.test.ts`
// checks every rule here, so a new glyph that breaks one fails the build.

import { vCorners, vFacets } from "@/components/hero/v3d/geometry";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import {
  atX,
  atY,
  direction,
  edge,
  go,
  meet,
  type GlyphPoint,
} from "@/components/brand/art/geometry";

export interface GlyphCircle {
  cx: number;
  cy: number;
  r: number;
  /** A solid dot (the pupil) instead of a stroked ring. */
  filled?: boolean;
}

export interface GlyphShape {
  /** Closed outlines, stroked. */
  polygons?: readonly (readonly GlyphPoint[])[];
  /** Open lines, stroked. */
  lines?: readonly (readonly GlyphPoint[])[];
  /** Only for the eye (the `seen` mark and glyphs that show it). */
  circles?: readonly GlyphCircle[];
  /** At most one facet, filled with currentColor at 20%, never stroked. */
  facet?: readonly GlyphPoint[];
}

export type DoorGlyph = "built" | "seen";
export type BrandGlyph =
  "play" | "pause" | "quote" | "arrow" | "arrow-out" | "email" | "phone";
export type GlyphName = DoorGlyph | BrandGlyph | ServiceGlyph;

/** Glyphs that point somewhere, so they mirror in RTL (AC-G3). */
export const directionalGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>([
  "arrow",
  "arrow-out",
]);

/** Glyphs drawn straight from the logo, so they keep its inner angles. */
export const logoGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>(["built"]);

/** Glyphs allowed to use circles: the ones that show the eye. */
export const eyeGlyphs: ReadonlySet<GlyphName> = new Set<GlyphName>([
  "seen",
  "seo",
]);

const rect = (x1: number, y1: number, x2: number, y2: number): GlyphPoint[] => [
  [x1, y1],
  [x2, y1],
  [x2, y2],
  [x1, y2],
];

// The logo V mapped onto the grid: x 2 to 22, centered at 12 (y flipped).
const toGrid =
  (scale: number, cx: number, cy: number) =>
  ([x, y]: readonly [number, number]): GlyphPoint => [
    cx + x * scale,
    cy - y * scale,
  ];

function builtMark(): GlyphShape {
  const map = toGrid(10, 12, 12);
  return { polygons: vFacets.map((facet) => facet.corners.map(map)) };
}

function play(): GlyphShape {
  const top: GlyphPoint = [7, 4];
  const bottom: GlyphPoint = [7, 20];
  const tip = meet(top, edge.f, bottom, edge.a);
  return {
    polygons: [[top, bottom, tip]],
    facet: [bottom, tip, [7, tip[1]]],
  };
}

function quote(): GlyphShape {
  const mark = (x: number) => {
    const corner: GlyphPoint = [x + 6, 12];
    return {
      box: rect(x, 6, x + 6, 12),
      tail: [corner, go(corner, edge.c, -6)],
    };
  };
  const first = mark(4);
  const second = mark(13);
  return {
    polygons: [first.box, second.box],
    lines: [first.tail, second.tail],
    facet: first.box,
  };
}

function arrow(): GlyphShape {
  const tip: GlyphPoint = [21, 12];
  const upper = go(tip, edge.e, 7);
  const lower = go(tip, edge.b, -7);
  return {
    lines: [
      [
        [3, 12],
        [20.5, 12],
      ],
      [upper, tip, lower],
    ],
    facet: [tip, upper, [upper[0], 12]],
  };
}

function arrowOut(): GlyphShape {
  const tip: GlyphPoint = [19, 5];
  return {
    lines: [
      [go(tip, edge.b, -19), tip],
      [[11, 5], tip, [19, 13]],
    ],
  };
}

function email(): GlyphShape {
  const flap = meet([3, 6], edge.f, [21, 6], edge.b);
  return {
    polygons: [rect(3, 6, 21, 18)],
    lines: [[[3, 6], flap, [21, 6]]],
    facet: [[3, 6], [21, 6], flap],
  };
}

function phone(): GlyphShape {
  const bend: GlyphPoint = [8, 9];
  const lowerPad = atX(bend, edge.f, 15);
  const foot: GlyphPoint = [14, 20];
  return {
    polygons: [
      [
        [3, 4],
        [8, 4],
        bend,
        lowerPad,
        [20, lowerPad[1]],
        [20, 20],
        foot,
        atX(foot, edge.f, 3),
      ],
    ],
    facet: [[3, 4], [8, 4], bend, [3, 9]],
  };
}

function agent(): GlyphShape {
  const tail = go([10, 16], edge.c, -4.5);
  const fold = meet([8, 8], edge.e, [16, 8], edge.b);
  return {
    polygons: [
      [[3, 4], [21, 4], [21, 16], [10, 16], tail, [tail[0], 16], [3, 16]],
    ],
    lines: [[[8, 8], fold, [16, 8]]],
    facet: [[8, 8], [16, 8], fold],
  };
}

function store(): GlyphShape {
  const apex = meet([9, 9], edge.c, [15, 9], edge.d);
  return {
    polygons: [rect(5, 9, 19, 20)],
    lines: [[[9, 9], apex, [15, 9]]],
    facet: rect(5, 9, 19, 20),
  };
}

function seo(): GlyphShape {
  const [dx, dy] = direction(edge.f);
  const rim: GlyphPoint = [10 - dx * 6.5, 10 - dy * 6.5];
  return {
    circles: [
      { cx: 10, cy: 10, r: 6.5 },
      { cx: 10, cy: 10, r: 2, filled: true },
    ],
    lines: [[rim, go(rim, edge.f, -7)]],
  };
}

function support(): GlyphShape {
  const topStart: GlyphPoint = [8, 4];
  const topEnd: GlyphPoint = [16, 4];
  const end = atY(topEnd, edge.d, 12);
  const start = atY(topStart, edge.c, 12);
  const nut = [
    topStart,
    topEnd,
    end,
    atY(end, edge.c, 20),
    atY(start, edge.d, 20),
    start,
  ];
  return { polygons: [nut], facet: [topStart, topEnd, end, start] };
}

function identity(): GlyphShape {
  const map = toGrid(7, 12, 12.5);
  const c = vCorners;
  const outline = [
    c.leftTip,
    c.leftBase,
    c.point,
    c.rightBase,
    c.rightTip,
    c.valley,
  ].map(map);
  return { polygons: [rect(3, 3, 21, 21), outline], facet: outline };
}

function film(): GlyphShape {
  return {
    polygons: [rect(3, 10, 21, 20), rect(3, 6, 21, 10)],
    lines: [
      [[7, 10], atY([7, 10], edge.c, 6)],
      [[13, 10], atY([13, 10], edge.c, 6)],
    ],
    facet: rect(3, 6, 21, 10),
  };
}

function motion(): GlyphShape {
  const apex = meet([12, 18], edge.c, [21, 18], edge.d);
  const triangle: GlyphPoint[] = [[12, 18], [21, 18], apex];
  return {
    polygons: [triangle],
    lines: [
      [
        [3, 8],
        [8, 8],
      ],
      [
        [3, 12],
        [10, 12],
      ],
      [
        [3, 16],
        [8, 16],
      ],
    ],
    facet: triangle,
  };
}

function ads(): GlyphShape {
  const top = atX([8, 10], edge.a, 16);
  const bottom = atX([8, 14], edge.e, 16);
  return {
    polygons: [rect(3, 10, 8, 14), [[8, 10], top, bottom, [8, 14]]],
    lines: [
      [
        [19, 12],
        [22, 12],
      ],
    ],
    facet: rect(3, 10, 8, 14),
  };
}

function writing(): GlyphShape {
  const heel: GlyphPoint = [14, 17];
  const toe: GlyphPoint = [17, 17];
  const nib = meet(heel, edge.c, toe, edge.a);
  return {
    polygons: [[heel, toe, go(toe, edge.c, 11), go(heel, edge.c, 11)]],
    lines: [
      [heel, nib, toe],
      [
        [3, 7],
        [12, 7],
      ],
      [
        [3, 12],
        [11, 12],
      ],
      [
        [3, 17],
        [8, 17],
      ],
    ],
    facet: [heel, toe, nib],
  };
}

export const glyphShapes: Readonly<Record<GlyphName, GlyphShape>> = {
  built: builtMark(),
  seen: {
    circles: [
      { cx: 12, cy: 12, r: 8 },
      { cx: 12, cy: 12, r: 2.4, filled: true },
    ],
  },
  play: play(),
  pause: {
    polygons: [rect(7, 5, 10, 19), rect(14, 5, 17, 19)],
    facet: rect(7, 5, 10, 19),
  },
  quote: quote(),
  arrow: arrow(),
  "arrow-out": arrowOut(),
  email: email(),
  phone: phone(),
  web: {
    polygons: [rect(3, 5, 21, 19)],
    lines: [
      [
        [3, 9],
        [21, 9],
      ],
      [[10, 17], go([10, 17], edge.c, 6)],
    ],
    facet: rect(3, 5, 21, 9),
  },
  mobile: {
    polygons: [rect(7, 3, 17, 21)],
    lines: [
      [
        [10, 6],
        [14, 6],
      ],
      [
        [10.5, 18],
        [13.5, 18],
      ],
    ],
  },
  store: store(),
  design: {
    polygons: [rect(3, 4, 21, 20)],
    lines: [
      [
        [9, 4],
        [9, 20],
      ],
      [
        [9, 10],
        [21, 10],
      ],
    ],
    facet: rect(3, 4, 9, 20),
  },
  agent: agent(),
  system: {
    polygons: [rect(3, 3, 9, 9), rect(15, 3, 21, 9), rect(9, 15, 15, 21)],
    lines: [
      [
        [9, 6],
        [15, 6],
      ],
      [
        [6, 9],
        [6, 18],
        [9, 18],
      ],
      [
        [18, 9],
        [18, 18],
        [15, 18],
      ],
    ],
    facet: rect(9, 15, 15, 21),
  },
  integration: {
    lines: [
      [[3, 8], [21, 8], go([21, 8], edge.e, 4.5)],
      [[21, 16], [3, 16], go([3, 16], edge.f, -4.5)],
    ],
  },
  seo: seo(),
  hosting: {
    polygons: [rect(3, 4, 21, 10), rect(3, 14, 21, 20)],
    lines: [
      [
        [6, 7],
        [9, 7],
      ],
      [
        [6, 17],
        [9, 17],
      ],
    ],
    facet: rect(3, 4, 21, 10),
  },
  support: support(),
  identity: identity(),
  film: film(),
  motion: motion(),
  social: {
    lines: [
      [[5, 20], atY([5, 20], edge.c, 4)],
      [[11, 20], atY([11, 20], edge.c, 4)],
      [
        [4, 9],
        [21, 9],
      ],
      [
        [3, 15],
        [20, 15],
      ],
    ],
  },
  ads: ads(),
  writing: writing(),
};

export const glyphNames = Object.keys(glyphShapes) as GlyphName[];
