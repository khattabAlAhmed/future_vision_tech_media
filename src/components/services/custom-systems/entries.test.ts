import { describe, expect, it } from "vitest";

import { later, stockAfter, weekAfter, wheelsOf, withEntries } from "./entries";
import { fieldNames } from "./machine-state";
import { samples } from "./samples";

describe("what an entry brings", () => {
  // covers: AC-C3 (spec 0023.5)
  it("comes half an hour later and one number higher each time", () => {
    expect(later("11:00", 0)).toBe("11:00");
    expect(later("11:00", 3)).toBe("12:30");
    expect(later("12:30", 1)).toBe("1:00");
    expect(later("طلب 219", 2)).toBe("طلب 221");
    expect(later("Order 219", 1)).toBe("Order 220");
    expect(later("Hall 2", 5)).toBe("Hall 2");
  });

  // covers: AC-C3
  it("is a new row under the others", () => {
    const rows = [
      ["9:00", "A"],
      ["9:30", "B"],
    ] as const;
    const after = withEntries<readonly [string, string]>(
      rows,
      ["10:00", "C"],
      2,
    );
    expect(after.map(({ row }) => row)).toEqual([
      ...rows,
      ["10:00", "C"],
      ["10:30", "C"],
    ]);
    expect(new Set(after.map(({ key }) => key)).size).toBe(4);
  });

  // covers: AC-C3
  it("moves a row down when the same one comes again", () => {
    const after = withEntries<readonly [string, string]>(
      [
        ["A", "new"],
        ["B", "old"],
      ],
      ["A", "new"],
      3,
    );
    expect(after.map(({ row }) => row[0])).toEqual(["B", "A"]);
    expect(after.map(({ place }) => place)).toEqual([0, 1]);
  });
});

describe.each(fieldNames)("the numbers of the field %s", (field) => {
  const { stock, uses, week } = samples[field];

  // covers: AC-C3
  it("take from the first thing only, and never go below zero", () => {
    for (let entries = 0; entries < 400; entries++) {
      const tubes = stockAfter(field, entries);
      expect(tubes.map(({ left }) => left)).toEqual([
        Math.max(0, (stock[0]?.left ?? 0) - entries * uses),
        ...stock.slice(1).map(({ left }) => left),
      ]);
      for (const { level } of tubes) {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
      // A phone has room for two.
      expect(tubes.filter(({ isSpare }) => isSpare)).toHaveLength(1);
    }
  });

  // covers: AC-C3
  it("add each entry to today, and no bar is higher than its screen", () => {
    for (const entries of [0, 1, 9, 100]) {
      const days = weekAfter(field, entries);
      const sum = (numbers: readonly number[]) =>
        numbers.reduce((all, one) => all + one, 0);
      expect(sum(days.map(({ count }) => count))).toBe(sum(week) + entries);
      expect(days.at(-1)?.count).toBe((week.at(-1) ?? 0) + entries);
      for (const { level } of days) expect(level).toBeLessThan(1);
    }
  });
});

it("shows a number as wheels", () => {
  expect(wheelsOf(7, 3)).toEqual([0, 0, 7]);
  expect(wheelsOf(1130)).toEqual([1, 1, 3, 0]);
});
