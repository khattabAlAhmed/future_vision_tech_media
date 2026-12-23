import { describe, expect, it } from "vitest";

import { glyphAngles, segmentAngle } from "@/components/brand/art/geometry";
import type { ArtPoint } from "@/components/brand/art/kit";

import { glassPanes, glassTile, TILE, trimTile } from "./tiles";

// The pattern tiles (spec 0020.2, AC-S9): the files in public/art/ are file
// snapshots of the generator, so they never drift from the code.

const coords = (svg: string) =>
  [...svg.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].flatMap((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);

/** The signed area of a pane; every pane is drawn clockwise, y down. */
const area = (points: readonly ArtPoint[]) =>
  points.reduce((sum, [x, y], i) => {
    const [u, v] = points[(i + 1) % points.length] ?? [x, y];
    return sum + (x * v - u * y) / 2;
  }, 0);

describe("the facet pattern tiles", () => {
  // covers: AC-S9 (spec 0020.2)
  it.each([
    ["trim", trimTile],
    ["glass", glassTile],
  ] as const)(
    "%s is a 240 tile under 3 KB, as saved in public/art",
    async (name, tile) => {
      const svg = tile();
      expect(svg).toContain(`viewBox="0 0 ${TILE} ${TILE}"`);
      expect(new TextEncoder().encode(svg).length).toBeLessThan(3 * 1024);
      await expect(`${svg}\n`).toMatchFileSnapshot(
        `../../../public/art/${name}.svg`,
      );
    },
  );

  // covers: AC-S9 (spec 0020.2)
  it("trim keeps its shapes inside the tile, so it has no seam", () => {
    expect(coords(trimTile()).every((v) => v > 0 && v < TILE)).toBe(true);
  });

  // covers: AC-S9 (spec 0020.2)
  it("glass is one connected sheet: no pane overlaps or leaves a gap", () => {
    const areas = glassPanes().map(({ points }) => area(points));
    expect(Math.min(...areas)).toBeGreaterThan(0);
    expect(areas.reduce((sum, a) => sum + a, 0)).toBeCloseTo(TILE * TILE, 3);
  });

  // covers: AC-S9, AC-1 (spec 0020)
  it("glass is cut only along the V's edges and the upright", () => {
    const allowed = glyphAngles();
    for (const { points } of glassPanes()) {
      points.forEach((a, i) => {
        const b = points[(i + 1) % points.length] ?? a;
        if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1) return;
        const angle = segmentAngle(a, b);
        const off = Math.min(...allowed.map((v) => Math.abs(v - angle)));
        expect(off, `${angle} degrees`).toBeLessThan(0.1);
      });
    }
  });

  // covers: AC-S9 (spec 0020.2)
  it("glass repeats with no seam: a pane cut by one side goes on at the other", () => {
    const panes = [
      ...glassTile().matchAll(/<polygon fill="(.+?)" .*?points="(.+?)"/g),
    ].map(([, fill, points]) => ({
      fill,
      points: coords(points ?? ""),
    }));
    // Compared to the tenth the file is written to.
    const has = (fill: string | undefined, points: number[]) =>
      panes.some(
        (pane) =>
          pane.fill === fill &&
          pane.points.length === points.length &&
          pane.points.every((v, i) => Math.abs(v - (points[i] ?? 0)) < 0.11),
      );
    let crossing = 0;
    for (const { fill, points } of panes) {
      for (const axis of [0, 1]) {
        const along = points.filter((_, i) => i % 2 === axis);
        for (const [side, shift] of [
          [0, TILE],
          [TILE, -TILE],
        ] as const) {
          if (Math.min(...along) >= side || Math.max(...along) <= side)
            continue;
          crossing += 1;
          const twin = points.map((v, i) => (i % 2 === axis ? v + shift : v));
          expect(has(fill, twin), `${points.join(" ")}`).toBe(true);
        }
      }
    }
    expect(crossing).toBeGreaterThan(0);
  });

  // covers: AC-S9 (spec 0020.2)
  it("trim draws lines only, so it works as a mask", () => {
    expect(trimTile()).toContain('fill="none"');
    expect(trimTile()).not.toMatch(/fill="#/);
  });
});
