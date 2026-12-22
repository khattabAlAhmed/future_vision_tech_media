import type { CountryMapData, LonLat } from "./types";

// Longitude and latitude to board units (spec 0020.3, AC-M3): a flat
// (equirectangular) projection, narrowed by the cosine of the country's
// middle latitude so its shape is right, then fitted inside the hero board.

export type BoardPoint = readonly [number, number];

const MAX = { width: 960, height: 720 } as const;
const PADDING = { x: 20, y: 20 } as const;

export interface CountryProjection {
  /** The fitted board: the map's own viewBox size. */
  width: number;
  height: number;
  project: (point: LonLat) => BoardPoint;
}

/** `[west, south, east, north]` of the outline, in degrees. */
export function boundsOf(
  outline: CountryMapData["outline"],
): readonly [number, number, number, number] {
  return outline
    .flat()
    .reduce<readonly [number, number, number, number]>(
      ([w, s, e, n], [lon, lat]) => [
        Math.min(w, lon),
        Math.min(s, lat),
        Math.max(e, lon),
        Math.max(n, lat),
      ],
      [Infinity, Infinity, -Infinity, -Infinity],
    );
}

export function projectionOf({
  outline,
  padding = PADDING,
}: Pick<CountryMapData, "outline" | "padding">): CountryProjection {
  const [west, south, east, north] = boundsOf(outline);
  const squeeze = Math.cos((((south + north) / 2) * Math.PI) / 180);
  const spanX = (east - west) * squeeze;
  const spanY = north - south;
  const scale = Math.min(
    (MAX.width - padding.x * 2) / spanX,
    (MAX.height - padding.y * 2) / spanY,
  );
  return {
    width: Math.round(spanX * scale + padding.x * 2),
    height: Math.round(spanY * scale + padding.y * 2),
    project: ([lon, lat]) => [
      padding.x + (lon - west) * squeeze * scale,
      padding.y + (north - lat) * scale,
    ],
  };
}
