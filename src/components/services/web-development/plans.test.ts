import { describe, expect, it } from "vitest";

import {
  placeBlock,
  planBlocks,
  planNames,
  plans,
  type Block,
  type PlanName,
} from "./plans";

const placed = (name: PlanName, dir: "rtl" | "ltr") =>
  planBlocks.map((block) => ({ block, ...placeBlock(name, block, dir) }));

const overlap = (a: Block, b: Block) =>
  a.x < b.x + b.width &&
  b.x < a.x + a.width &&
  a.y < b.y + b.depth &&
  b.y < a.y + a.depth;

describe.each(planNames)("the %s plan", (name) => {
  // covers: AC-W11 (spec 0023.1)
  it.each(["rtl", "ltr"] as const)("fits the ground in %s", (dir) => {
    const blocks = placed(name, dir);
    for (const { x, y, width, depth, height } of blocks) {
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(100);
      expect(y + depth).toBeLessThanOrEqual(100);
      expect(Math.min(width, depth, height)).toBeGreaterThan(0);
    }
    const crossing = blocks.flatMap((a, i) =>
      blocks
        .slice(i + 1)
        .filter((b) => overlap(a, b))
        .map((b) => `${a.block} and ${b.block}`),
    );
    expect(crossing).toEqual([]);
  });

  it("gives its five parts blocks of their own, the amber one last", () => {
    const { parts } = plans[name];
    const used = parts.flat();
    expect(new Set(used).size).toBe(used.length);
    expect(parts.at(-1)).toEqual(["act"]);
  });

  it("is mirrored in Arabic", () => {
    const ltr = placed(name, "ltr");
    placed(name, "rtl").forEach((block, i) => {
      const other = ltr[i]!;
      expect(block.x).toBeCloseTo(100 - other.x - other.width);
      expect({ ...block, x: 0 }).toEqual({ ...other, x: 0 });
    });
  });
});
