// Turns Natural Earth's country outlines into the small rings the country
// map draws (spec 0020.3, AC-M2). Run by hand, never by the build:
//
//   1. Download ne_10m_admin_0_countries.geojson (public domain) from
//      https://github.com/nvkelso/natural-earth-vector into
//      scripts/maps/source/ (git ignored).
//   2. node scripts/maps/simplify.ts SA YE
//
// It rewrites only the block between `outline:start` and `outline:end` in
// src/lib/maps/countries/<code>.ts; names and cities are written by hand.

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export type Point = readonly [number, number];
export type Ring = readonly Point[];

export const MAX_POINTS = 400;
/** Islands smaller than this (square degrees, about 25 km²) are left out. */
const MIN_AREA = 0.002;
/** The tolerance search step, in degrees. */
const STEP = 0.001;

/** Distance from `p` to the segment `a` to `b`. */
function distance(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const length = dx * dx + dy * dy;
  const t =
    length === 0
      ? 0
      : Math.min(
          1,
          Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / length),
        );
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/** The index and distance of the point farthest from the line's own chord. */
function farthest(points: Ring): { index: number; distance: number } {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return { index: 0, distance: 0 };
  return points.reduce(
    (best, p, index) => {
      const d = distance(p, first, last);
      return d > best.distance ? { index, distance: d } : best;
    },
    { index: 0, distance: 0 },
  );
}

/** Ramer Douglas Peucker on an open line; both ends are always kept. */
export function simplifyLine(points: Ring, tolerance: number): Point[] {
  if (points.length < 3) return [...points];
  const far = farthest(points);
  if (far.distance <= tolerance) {
    return [points[0]!, points[points.length - 1]!];
  }
  return [
    ...simplifyLine(points.slice(0, far.index + 1), tolerance).slice(0, -1),
    ...simplifyLine(points.slice(far.index), tolerance),
  ];
}

/**
 * The same on a closed ring (first point repeated last). The ring is split
 * at the point farthest from its start, so neither half has a zero chord.
 * Returns an open ring: the last point is not a repeat of the first.
 */
export function simplifyRing(ring: Ring, tolerance: number): Point[] {
  const { index } = farthest(ring);
  if (index === 0) return ring.slice(0, 1);
  return [
    ...simplifyLine(ring.slice(0, index + 1), tolerance).slice(0, -1),
    ...simplifyLine(ring.slice(index), tolerance).slice(0, -1),
  ];
}

/** A ring's area, in square degrees (shoelace). */
export function ringArea(ring: Ring): number {
  const sum = ring.reduce((total, [x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length]!;
    return total + (x1 * y2 - x2 * y1);
  }, 0);
  return Math.abs(sum) / 2;
}

const round3 = (value: number) => Math.round(value * 1000) / 1000;

/**
 * Every ring worth drawing, largest first, at the smallest tolerance that
 * keeps the whole country within `max` points, rounded to 3 decimals.
 */
export function simplifyCountry(
  rings: readonly Ring[],
  max: number = MAX_POINTS,
): { rings: Point[][]; tolerance: number } {
  const kept = rings
    .filter((ring) => ringArea(ring) >= MIN_AREA)
    .sort((a, b) => ringArea(b) - ringArea(a));
  const at = (tolerance: number) =>
    kept
      .map((ring) => simplifyRing(ring, tolerance))
      .filter((ring) => ring.length >= 3);
  const count = (list: Point[][]) =>
    list.reduce((total, ring) => total + ring.length, 0);
  let steps = 0;
  while (count(at(steps * STEP)) > max) steps += 1;
  const tolerance = round3(steps * STEP);
  return {
    tolerance,
    rings: at(tolerance).map((ring) =>
      ring.map(([lon, lat]): Point => [round3(lon), round3(lat)]),
    ),
  };
}

interface Feature {
  properties: { ISO_A2_EH?: string };
  geometry:
    | { type: "Polygon"; coordinates: Ring[] }
    | { type: "MultiPolygon"; coordinates: Ring[][] };
}

/** The outer ring of every polygon (neither country has a hole). */
function outerRings({ geometry }: Feature): Ring[] {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.flatMap((polygon) => (polygon[0] ? [polygon[0]] : []));
}

function outlineBlock(rings: Point[][], tolerance: number, date: string) {
  const text = rings.map((ring) => {
    const points = ring.map(([lon, lat]) => `[${lon},${lat}]`);
    const rows = Array.from({ length: Math.ceil(points.length / 5) }, (_, i) =>
      points.slice(i * 5, i * 5 + 5).join(", "),
    );
    return `    [\n      ${rows.join(",\n      ")},\n    ],`;
  });
  return [
    "// outline:start",
    `  // Natural Earth admin 0 countries, 1:10m (public domain), read ${date},`,
    `  // tolerance ${tolerance} degrees. Written by scripts/maps/simplify.ts, never by hand.`,
    "  // prettier-ignore",
    "  outline: [",
    ...text,
    "  ],",
    "  // outline:end",
  ].join("\n");
}

function main(codes: readonly string[]): void {
  const source = new URL(
    "./source/ne_10m_admin_0_countries.geojson",
    import.meta.url,
  );
  const { features } = JSON.parse(readFileSync(source, "utf8")) as {
    features: Feature[];
  };
  const date = new Date().toISOString().slice(0, 10);
  for (const code of codes) {
    const feature = features.find((f) => f.properties.ISO_A2_EH === code);
    if (!feature) throw new Error(`No country ${code} in the source file.`);
    const { rings, tolerance } = simplifyCountry(outerRings(feature));
    const file = new URL(
      `../../src/lib/maps/countries/${code.toLowerCase()}.ts`,
      import.meta.url,
    );
    const before = readFileSync(file, "utf8");
    const block = /\/\/ outline:start[\s\S]*?\/\/ outline:end/;
    if (!block.test(before)) throw new Error(`No outline block for ${code}.`);
    writeFileSync(
      file,
      before.replace(block, () => outlineBlock(rings, tolerance, date)),
    );
    console.log(
      `${code}: ${rings.length} rings, ${rings.flat().length} points, tolerance ${tolerance}`,
    );
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href)
  main(process.argv.slice(2));
