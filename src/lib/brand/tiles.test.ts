import { describe, expect, it } from "vitest";

import { glassTile, TILE, trimTile } from "./tiles";

// The pattern tiles (spec 0020.2, AC-S9): the files in public/art/ are file
// snapshots of the generator, so they never drift from the code.

const coords = (svg: string) =>
  [...svg.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].flatMap((m) => [
    Number(m[1]),
    Number(m[2]),
  ]);

describe("the facet pattern tiles", () => {
  // covers: AC-S9 (spec 0020.2)
  it.each([
    ["trim", trimTile],
    ["glass", glassTile],
  ] as const)(
    "%s is a 240 tile under 3 KB with no seam",
    async (name, tile) => {
      const svg = tile();
      expect(svg).toContain(`viewBox="0 0 ${TILE} ${TILE}"`);
      expect(new TextEncoder().encode(svg).length).toBeLessThan(3 * 1024);
      expect(coords(svg).every((v) => v > 0 && v < TILE)).toBe(true);
      await expect(`${svg}\n`).toMatchFileSnapshot(
        `../../../public/art/${name}.svg`,
      );
    },
  );

  // covers: AC-S9 (spec 0020.2)
  it("trim draws lines only, so it works as a mask", () => {
    expect(trimTile()).toContain('fill="none"');
    expect(trimTile()).not.toMatch(/fill="#/);
  });
});
