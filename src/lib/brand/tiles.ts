import { edge, meet } from "@/components/brand/art/geometry";
import type { ArtPoint } from "@/components/brand/art/kit";

// The two facet pattern tiles (spec 0020.2, AC-S9), as SVG text. A 240 by
// 240 tile (ten cells of the 24 grid) whose shapes stay inside it, so it
// repeats with no seam. The files in public/art/ are file snapshots of
// these strings: `npx vitest run -u src/lib/brand` rewrites them.

export const TILE = 240;
const CELL = 24;

const n = (value: number) => String(Math.round(value * 10) / 10);
const pts = (points: readonly ArtPoint[]) =>
  points.map(([x, y]) => `${n(x)},${n(y)}`).join(" ");

/** A downward wedge like the V's point: flat top, sides at edges e and a. */
function wedge([x, y]: ArtPoint, width: number): ArtPoint[] {
  const tl: ArtPoint = [x, y];
  const tr: ArtPoint = [x + width, y];
  return [tl, tr, meet(tl, edge.e, tr, edge.a)];
}

/** Trim (Built, drawn): facet outlines on grid nodes, in a half drop. */
export function trimTile(): string {
  const spots: [number, number, number][] = [
    [1, 1, 3],
    [6, 1, 2],
    [3, 5, 2],
    [7, 6, 2],
    [1, 8, 2],
    [5, 8, 3],
  ];
  const wedges = spots
    .map(([cx, cy, w]) => {
      const points = wedge([cx * CELL, cy * CELL], w * CELL);
      const apex = points[2] ?? [0, 0];
      return `<polygon points="${pts(points)}"/><path d="M${n(apex[0])} ${n(cy * CELL)}V${n(apex[1])}"/>`;
    })
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}" fill="none" stroke="#000" stroke-width="1.5">${wedges}</svg>`;
}

/** The five glass tones, fixed in the file (an SVG file cannot read CSS). */
export const glassTones = [
  "#ff7a59",
  "#f2a541",
  "#5ec6d0",
  "#1f5c5a",
  "#f5f3ef",
] as const;

/** Glass (Seen, lit): a field of small panes, each split along edge a. */
export function glassTile(): string {
  const width = 36;
  const height = width * Math.tan((edge.a * Math.PI) / 180);
  const step = TILE / 4;
  const panes: string[] = [];
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 4; col += 1) {
      const x = col * step + (step - width) / 2 + (row % 2 ? 6 : -6);
      const y = row * step + (step - height) / 2;
      const i = row * 4 + col;
      const first = glassTones[i % 5] ?? "#000";
      const second = glassTones[(i + 2) % 5] ?? "#000";
      const tl: ArtPoint = [x, y];
      const tr: ArtPoint = [x + width, y];
      const br: ArtPoint = [x + width, y + height];
      const bl: ArtPoint = [x, y + height];
      panes.push(
        `<polygon fill="${first}" points="${pts([tl, tr, bl])}"/>`,
        `<polygon fill="${second}" points="${pts([tr, br, bl])}"/>`,
      );
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}">${panes.join("")}</svg>`;
}
