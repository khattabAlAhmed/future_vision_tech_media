import { describe, expect, it } from "vitest";

import { movePost, postOn } from "./month-state";
import { dayCount, firstMonths, measures, results } from "./plan";
import { levelOf, markedIn, nextMonth, strengthOf } from "./report-state";

const { launch } = firstMonths;

describe("the report", () => {
  // covers: AC-H12
  it.each([
    ["reach", 12, 3],
    ["saves", 23, 20],
    ["chats", 26, 1],
  ] as const)(
    "%s: best on day %i, lowest on day %i",
    (measure, best, lowest) => {
      expect(markedIn(launch, measure)).toEqual({ best, lowest });
    },
  );

  // covers: AC-H12
  it("has one result for each post, and no two that tie at an end", () => {
    for (const measure of measures) {
      const sorted = results[measure].toSorted((a, b) => a - b);
      expect(sorted).toHaveLength(launch.length);
      expect(sorted[0]).not.toBe(sorted[1]);
      expect(sorted.at(-1)).not.toBe(sorted.at(-2));
    }
  });

  // covers: AC-H12
  it("follows a post that was moved", () => {
    const { best } = markedIn(launch, "saves");
    const empty = [best - 1, best + 1].find((day) => !postOn(launch, day))!;
    const { month, result } = movePost(launch, best, empty);
    expect(result).toBe("moved");
    expect(markedIn(month, "saves").best).toBe(empty);
  });

  // covers: AC-H12
  it("lights a better result stronger, and none goes out", () => {
    const [weak, strong] = [
      postOn(launch, markedIn(launch, "reach").lowest)!,
      postOn(launch, markedIn(launch, "reach").best)!,
    ];
    expect(strengthOf("reach", weak)).toBeGreaterThan(0);
    expect(strengthOf("reach", strong)).toBeGreaterThan(
      8 * strengthOf("reach", weak),
    );
    expect([0.1, 0.5, 1].map(levelOf)).toEqual([0, 1, 2]);
  });

  // covers: AC-H12
  it("plans the next month with six videos, as it says", () => {
    expect(new Set(nextMonth.map(({ day }) => day)).size).toBe(15);
    expect(nextMonth.every(({ day }) => day >= 1 && day <= dayCount)).toBe(
      true,
    );
    expect(nextMonth.filter(({ format }) => format === "video")).toHaveLength(
      6,
    );
  });
});
