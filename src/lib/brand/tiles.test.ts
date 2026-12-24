import { describe, expect, it } from "vitest";

import {
  faceOf,
  glassPieces,
  glassTile,
  sideOf,
  TILE,
  trimPieces,
  trimTile,
  wrapped,
  type TilePiece,
  type TilePoint,
} from "./tiles";

// The pattern tiles (spec 0021.2, AC-I9): the files in public/art/ are file
// snapshots of the generator, so they never drift from the code.

const { width, height } = TILE;

/** The shortest way between two pieces, over the tile's edges too. */
const apart = (a: TilePiece, b: TilePiece) => {
  const dx = Math.abs(a.at[0] - b.at[0]);
  const dy = Math.abs(a.at[1] - b.at[1]);
  return Math.hypot(Math.min(dx, width - dx), Math.min(dy, height - dy));
};

const area = (points: readonly TilePoint[]) =>
  points.reduce((sum, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length] ?? [x, y];
    return sum + (x * v - u * y) / 2;
  }, 0);

describe.each([
  ["trim", trimTile, trimPieces],
  ["glass", glassTile, glassPieces],
] as const)("the %s tile (AC-I9)", (name, tile, pieces) => {
  it("is under 3 KB, solid shapes only, as saved in public/art", async () => {
    const svg = tile();
    expect(svg).toContain(`viewBox="0 0 ${width} ${height}"`);
    expect(svg).not.toMatch(/stroke|NaN/);
    expect(new TextEncoder().encode(svg).length).toBeLessThan(3 * 1024);
    await expect(`${svg}\n`).toMatchFileSnapshot(
      `../../../public/art/${name}.svg`,
    );
  });

  it("gives every piece a lit face, and a side below and to the right", () => {
    for (const piece of pieces) {
      const face = faceOf(piece);
      const sides = sideOf(piece);
      expect(area(face)).toBeGreaterThan(0);
      expect(sides.length).toBeGreaterThan(0);
      expect(sides.length).toBeLessThan(face.length);
      for (const side of sides) expect(area(side)).toBeGreaterThan(0);
    }
  });

  it("shows no grid: gaps, sizes and turns are all uneven", () => {
    const gaps = pieces.map((a) =>
      Math.min(...pieces.filter((b) => b !== a).map((b) => apart(a, b))),
    );
    const mean = gaps.reduce((sum, gap) => sum + gap, 0) / gaps.length;
    const spread = Math.sqrt(
      gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0) / gaps.length,
    );
    expect(spread / mean).toBeGreaterThan(0.12);
    // No two pieces share a row, a column or a turn.
    for (const pick of [
      (p: TilePiece) => p.at[0],
      (p: TilePiece) => p.at[1],
      (p: TilePiece) => p.turn,
    ]) {
      expect(new Set(pieces.map(pick)).size).toBeGreaterThan(
        pieces.length * 0.85,
      );
    }
  });

  it("keeps its pieces apart, across the tile's edges too", () => {
    pieces.forEach((a, i) => {
      for (const b of pieces.slice(i + 1)) {
        expect(apart(a, b)).toBeGreaterThan(a.size + b.size);
      }
    });
  });

  it("goes on at the other side where a piece runs over the edge", () => {
    const over = pieces.filter((piece) => wrapped(faceOf(piece)).length > 1);
    expect(over.length).toBeGreaterThan(0);
    for (const piece of over) {
      const [first, second] = wrapped(faceOf(piece));
      const dx = Math.abs((first?.[0]?.[0] ?? 0) - (second?.[0]?.[0] ?? 0));
      const dy = Math.abs((first?.[0]?.[1] ?? 0) - (second?.[0]?.[1] ?? 0));
      expect([0, width]).toContain(Math.round(dx));
      expect([0, height]).toContain(Math.round(dy));
      expect(dx + dy).toBeGreaterThan(0);
    }
  });
});

it("trim holds light only, so it works as a mask", () => {
  expect(trimTile()).not.toMatch(/#[0-9a-f]/i);
});
