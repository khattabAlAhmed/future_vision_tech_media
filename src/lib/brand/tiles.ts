// The two pattern tiles (spec 0021.2, AC-I9), as SVG text: small pieces cut
// from one block and left where they fell, each with a lit face and a side
// in shade. Sizes, turns and gaps are all uneven and a piece may run over
// the tile's edge, so no grid shows where the tile repeats. The files in
// public/art/ are file snapshots of these strings:
// `npx vitest run -u src/lib/brand` rewrites them.

export type TilePoint = readonly [number, number];

export const TILE = { width: 880, height: 620 } as const;

/** The outlines the pieces are cut to, one unit from the middle to the tips. */
const cuts = {
  /** The logo's wing: a long facet. */
  wing: [
    [-1, -0.36],
    [0.92, -0.5],
    [-0.42, 0.78],
  ],
  /** A block with one corner cut off, as on the site's buttons. */
  block: [
    [-0.86, -0.56],
    [0.5, -0.56],
    [0.86, -0.2],
    [0.86, 0.56],
    [-0.86, 0.56],
  ],
  wedge: [
    [-0.7, -0.72],
    [0.82, -0.3],
    [0.42, 0.76],
    [-0.86, 0.46],
  ],
  bar: [
    [-1, -0.2],
    [1, -0.2],
    [0.8, 0.2],
    [-1, 0.2],
  ],
} as const satisfies Record<string, readonly TilePoint[]>;

export interface TilePiece {
  cut: keyof typeof cuts;
  at: TilePoint;
  /** From its middle to its furthest tip. */
  size: number;
  /** Degrees, clockwise. */
  turn: number;
}

const piece = (
  cut: keyof typeof cuts,
  x: number,
  y: number,
  size: number,
  turn: number,
): TilePiece => ({ cut, at: [x, y], size, turn });

/** Trim (Built, the footer): offcuts on a workshop floor. */
export const trimPieces: readonly TilePiece[] = [
  piece("wedge", 393, 176, 54, 138),
  piece("bar", 766, 214, 48, 159),
  piece("wing", 299, 380, 43, 122),
  piece("block", 725, 32, 39, 176),
  piece("bar", 589, 499, 36, 323),
  piece("block", 161, 206, 33, 137),
  piece("block", 816, 361, 30, 271),
  piece("wing", 811, 493, 28, 231),
  piece("block", 52, 63, 26, 261),
  piece("wing", 240, 602, 24, 77),
  piece("block", 413, 487, 22, 90),
  piece("wedge", 491, 246, 21, 19),
  piece("wedge", 173, 432, 20, 301),
  piece("wedge", 652, 377, 19, 290),
  piece("wing", 63, 453, 18, 147),
  piece("wing", 377, 42, 17, 67),
  piece("bar", 536, 26, 16, 295),
  piece("wing", 440, 590, 15, 205),
  piece("wedge", 545, 352, 15, 303),
  piece("wing", 119, 339, 14, 280),
  piece("wedge", 96, 562, 13, 223),
  piece("wing", 17, 193, 13, 4),
];

/** Glass (Seen, the state pages): larger pieces, further apart. */
export const glassPieces: readonly TilePiece[] = [
  piece("block", 293, 137, 96, 29),
  piece("wing", 68, 604, 80, 224),
  piece("wedge", 325, 454, 66, 315),
  piece("wedge", 648, 577, 56, 353),
  piece("wedge", 694, 167, 48, 271),
  piece("wedge", 53, 387, 42, 100),
  piece("bar", 796, 427, 36, 200),
  piece("wing", 5, 149, 31, 182),
  piece("bar", 642, 376, 27, 311),
  piece("wedge", 520, 266, 23, 128),
  piece("wing", 543, 464, 20, 50),
  piece("wing", 519, 120, 18, 131),
  piece("wedge", 779, 294, 16, 231),
];

/** How deep a piece is, down and to the right: the light is upper left. */
const depthOf = (size: number): TilePoint => [2 + size * 0.12, 3 + size * 0.24];

/** The piece's lit face, clockwise, with y down. */
export function faceOf({ cut, at, size, turn }: TilePiece): TilePoint[] {
  const a = (turn * Math.PI) / 180;
  return cuts[cut].map(([x, y]) => [
    at[0] + size * (x * Math.cos(a) - y * Math.sin(a)),
    at[1] + size * (x * Math.sin(a) + y * Math.cos(a)),
  ]);
}

/** The sides you can see, one below each edge turned away from the light. */
export function sideOf(tile: TilePiece): TilePoint[][] {
  const face = faceOf(tile);
  const [dx, dy] = depthOf(tile.size);
  return face.flatMap((a, i) => {
    const b = face[(i + 1) % face.length] ?? a;
    // The face runs clockwise, so its outside is on the left of each edge.
    const out = (b[1] - a[1]) * dx - (b[0] - a[0]) * dy;
    return out > 0
      ? [[b, a, [a[0] + dx, a[1] + dy], [b[0] + dx, b[1] + dy]]]
      : [];
  });
}

const n = (value: number) => String(Math.round(value));
const path = (shapes: readonly (readonly TilePoint[])[]) =>
  shapes
    .map((points) => `M${points.map(([x, y]) => `${n(x)} ${n(y)}`).join("L")}Z`)
    .join("");

/** Each shape again on every side of the tile it runs over. */
export function wrapped(shape: readonly TilePoint[]): TilePoint[][] {
  const { width, height } = TILE;
  return [-width, 0, width].flatMap((dx) =>
    [-height, 0, height].flatMap((dy) => {
      const moved = shape.map(([x, y]): TilePoint => [x + dx, y + dy]);
      const xs = moved.map(([x]) => x);
      const ys = moved.map(([, y]) => y);
      const seen =
        Math.max(...xs) > 0 &&
        Math.min(...xs) < width &&
        Math.max(...ys) > 0 &&
        Math.min(...ys) < height;
      return seen ? [moved] : [];
    }),
  );
}

const svg = (body: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE.width}" height="${TILE.height}" viewBox="0 0 ${TILE.width} ${TILE.height}">${body}</svg>`;

/** One layer of the tile: the sides at `side`, the faces at `face`. */
const layer = (
  pieces: readonly TilePiece[],
  { fill = "", face = 1, side = 0.4 },
) =>
  `<path${fill} opacity="${side}" d="${path(pieces.flatMap(sideOf).flatMap(wrapped))}"/>` +
  `<path${fill} opacity="${face}" d="${path(pieces.map(faceOf).flatMap(wrapped))}"/>`;

/** Trim is a mask, so it holds light only: the page gives it its colour. */
export const trimTile = (): string => svg(layer(trimPieces, {}));

/** The glass tones, fixed in the file (an SVG file cannot read CSS). */
const glassTones = ["#5ec6d0", "#5ec6d0", "#2f8a8a", "#ff7a59"] as const;

/** Glass lets light through its face and holds it in its cut side. */
export const glassTile = (): string =>
  svg(
    glassTones
      .map((tone, k) =>
        layer(
          glassPieces.filter((_, i) => i % glassTones.length === k),
          { fill: ` fill="${tone}"`, face: k === 1 ? 0.35 : 0.6, side: 1 },
        ),
      )
      .join(""),
  );
