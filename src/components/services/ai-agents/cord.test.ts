import { describe, expect, it } from "vitest";

import {
  carried,
  carryLength,
  cordEnd,
  hangCord,
  linkCount,
  plugIn,
  pointsOn,
  stepCord,
  stirOf,
  type BoardSize,
  type Cord,
  type Plugs,
} from "./cord";

const wide: BoardSize = {
  width: 1200,
  height: 460,
  isTall: false,
  isRtl: false,
  plug: 60,
};
const tall: BoardSize = { ...wide, width: 340, height: 520, isTall: true };
/** Every pair of holes, as they stand on the two boards. */
const pairsOn = (size: BoardSize): Plugs[] =>
  [0, 1, 2, 3].flatMap((a) =>
    [0, 1, 2, 3].map((b) => {
      const hole = (i: number, isSystem: boolean) =>
        size.isTall
          ? {
              x: size.width * (i % 2 ? 0.62 : 0.38),
              y: (isSystem ? 330 : 80) + Math.floor(i / 2) * 98,
            }
          : { x: isSystem !== size.isRtl ? 800 : 400, y: 90 + i * 100 };
      return {
        channel: plugIn("channel", hole(a, false), size),
        system: plugIn("system", hole(b, true), size),
      };
    }),
  );
const boards = [
  ["beside each other", wide],
  ["beside each other in Arabic", { ...wide, isRtl: true }],
  ["over each other", tall],
] as const;
const lengthOf = (cord: Cord) => cord.reach * (linkCount - 1);

describe.each(boards)("the cord with its sides %s", (_, size) => {
  const cords = pairsOn(size).map((plugs) => hangCord(plugs, size));

  // covers: AC-A8 (spec 0023.4)
  it("hangs between any two holes, in its two plugs", () => {
    expect(cords).toHaveLength(16);
    for (const { links, plugs } of cords) {
      expect(links).toHaveLength(linkCount);
      const { x, y } = cordEnd(plugs.channel, size);
      expect(links[0]?.x).toBeCloseTo(x, 0);
      expect(links[0]?.y).toBeCloseTo(y, 0);
      const end = cordEnd(plugs.system, size);
      expect(links.at(-1)?.x).toBeCloseTo(end.x, 0);
      expect(links.at(-1)?.y).toBeCloseTo(end.y, 0);
    }
  });

  // covers: AC-A8
  it("comes to rest, and stays on the board", () => {
    for (const cord of cords) {
      expect(stirOf(stepCord(cord, size))).toBeLessThan(0.6);
      for (const { x, y } of cord.links) {
        expect(x).toBeGreaterThan(-20);
        expect(x).toBeLessThan(size.width + 20);
        expect(y).toBeLessThan(size.height + 60);
      }
    }
  });

  it("is drawn as one smooth line", () => {
    for (const cord of cords) {
      const points = pointsOn(cord, 4);
      expect(points.length).toBeGreaterThan(lengthOf(cord) / 5);
      points.slice(1).forEach(({ x, y, u, v }, i) => {
        const before = points[i];
        if (!before) throw new Error("No point");
        expect(Math.hypot(x - before.x, y - before.y)).toBeLessThan(9);
        // From one point to the next it turns by less than 35 degrees.
        expect(u * before.u + v * before.v).toBeGreaterThan(0.8);
      });
    }
  });
});

describe("a plug", () => {
  const [from, to] = [90, 390].map((y) =>
    plugIn("channel", { x: 400, y }, wide),
  );

  // covers: AC-A8
  it("goes out of one hole and all the way into the other", () => {
    if (!from || !to) throw new Error("No plug");
    expect(carried(from, to, 0)).toMatchObject({ x: from.x, depth: 1 });
    expect(carried(from, to, 0.5).depth).toBe(0);
    const { x, y, depth } = carried(from, to, 1);
    expect(x).toBeCloseTo(to.x, 3);
    expect(y).toBeCloseTo(to.y, 3);
    expect(depth).toBeCloseTo(1, 6);
  });

  it("takes longer for a longer way, and never long", () => {
    expect(carryLength({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe(360);
    expect(carryLength({ x: 0, y: 0 }, { x: 900, y: 0 })).toBe(620);
  });

  it("points to the other side of the board, in both directions", () => {
    const rtl = { ...wide, isRtl: true };
    expect(plugIn("channel", { x: 400, y: 0 }, wide).side).toBe(1);
    expect(plugIn("system", { x: 800, y: 0 }, wide).side).toBe(-1);
    expect(plugIn("channel", { x: 800, y: 0 }, rtl).side).toBe(-1);
    expect(plugIn("system", { x: 400, y: 0 }, rtl).side).toBe(1);
  });
});

describe("the cord's own values", () => {
  it("are left as they were by a step", () => {
    const [plugs] = pairsOn(wide);
    if (!plugs) throw new Error("No plugs");
    const cord = hangCord(plugs, wide);
    const before = structuredClone(cord);
    stepCord(cord, wide);
    expect(cord).toEqual(before);
  });
});
