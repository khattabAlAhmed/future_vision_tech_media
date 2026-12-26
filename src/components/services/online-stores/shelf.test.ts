import { describe, expect, it } from "vitest";

import { goods } from "./goods";
import { goodNames } from "./pictures";
import { goalFor, placeAt } from "./route";
import { benchPlace, longest, runOf, spread } from "./shelf";

describe("the owner's shelves", () => {
  // covers: AC-S1 (spec 0023.2)
  it("hold their full stock in their width", () => {
    for (const name of goodNames) expect(runOf(name)).toBeLessThan(longest);
    expect(runOf("comb") + runOf("gift")).toBeLessThan(longest);
    expect(runOf("jar", spread)).toBeLessThanOrEqual(longest);
  });
});

describe("the bench", () => {
  const most = goodNames.reduce((sum, name) => sum + goods[name].stock, 0);

  // covers: AC-S2
  it("gives every thing of the largest order a place of its own", () => {
    for (let count = 1; count <= most; count += 1) {
      const places = Array.from({ length: count }, (_, i) =>
        benchPlace(i, count),
      );
      const keys = places.map(({ row, across }) => `${row} ${across}`);
      expect(new Set(keys).size).toBe(count);
      for (const { row, across, steps } of places) {
        expect(row).toBeLessThan(3);
        expect(Math.abs(across)).toBeLessThanOrEqual(steps / 2 + 0.5);
      }
    }
  });
});

describe("the parcel on its rail", () => {
  const rail = { top: 0, bottom: 14, height: 14 };

  // covers: AC-S9
  it.each([1, 2, 6, 8])("goes from the first to the last of %i", (steps) => {
    const at = (bottom: number) =>
      goalFor({
        rail: { ...rail, bottom },
        isDown: false,
        view: 900,
        steps,
      });
    expect(at(2000)).toBe(0);
    expect(at(-2000)).toBe(steps - 1);
    const stops = Array.from({ length: steps }, (_, i) => i * 200);
    expect(placeAt(stops, 0)).toBe(0);
    expect(placeAt(stops, steps - 1)).toBe((steps - 1) * 200);
  });

  it("is between two stops while it moves, in either direction", () => {
    expect(placeAt([0, 100, 300], 1.5)).toBe(200);
    expect(placeAt([0, -100, -300], 0.5)).toBe(-50);
    expect(placeAt([], 0)).toBe(0);
  });
});
