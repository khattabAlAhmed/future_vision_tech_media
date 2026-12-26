import { describe, expect, it } from "vitest";

import { passedAt, rowPlan, tally, travelOf } from "./rows";
import { startAt } from "./roller-engine";
import { systemWords } from "./words";

// A row and the roller, in pixels, on a large screen and on a phone.
const sizes = [
  { row: 56, bar: 78 },
  { row: 108, bar: 58 },
];

describe("the roller", () => {
  // covers: AC-C7 (spec 0023.5)
  it("counts the rows it has passed, each in one place", () => {
    for (let passed = 0; passed <= rowPlan.length; passed++) {
      const { ok, merged, check } = tally(passed);
      expect(ok + merged + check).toBe(passed);
    }
    expect(tally(0)).toEqual({ ok: 0, merged: 0, check: 0 });
    expect(tally(rowPlan.length)).toEqual({ ok: 4, merged: 1, check: 2 });
  });

  // covers: AC-C7
  it("passes every row on its way down, one after another", () => {
    for (const { row, bar } of sizes) {
      const seen = Array.from({ length: 1001 }, (_, i) =>
        passedAt(i / 1000, row, bar),
      );
      expect([...new Set(seen)]).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
      expect(seen).toEqual(seen.toSorted((a, b) => a - b));
      // It opens with the first row behind it, and rests under the last one.
      expect(passedAt(startAt, row, bar)).toBe(1);
      expect(travelOf(row, bar)).toBeGreaterThan(rowPlan.length * row);
    }
    expect(passedAt(0.5, 0, 0)).toBe(rowPlan.length);
  });
});

describe.each(["ar", "en"] as const)("the rows in %s", (locale) => {
  const { rows } = systemWords[locale].sheet;

  // covers: AC-C7
  it("say what is missing where it is missing, and nowhere else", () => {
    expect(rows).toHaveLength(rowPlan.length);
    const missing = locale === "ar" ? /ناقص/ : /missing/i;
    rows.forEach(({ clean }, i) => {
      const gaps = clean.flatMap((text, column) =>
        missing.test(text) ? [column] : [],
      );
      expect(gaps).toEqual(rowPlan[i]?.gaps);
      expect(gaps.length > 0).toBe(rowPlan[i]?.state === "check");
    });
  });

  // covers: AC-C7
  it("join only a row that is the same as the one above it", () => {
    rows.forEach(({ clean }, i) => {
      const isSame = clean.join() === rows[i - 1]?.clean.join();
      expect(isSame).toBe(rowPlan[i]?.state === "merged");
    });
  });
});
