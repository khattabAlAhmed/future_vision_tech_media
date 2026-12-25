import { expect, it } from "vitest";

import { firstTextSeconds } from "./first-text";

const paint = { paintedAt: 1234, activatedAt: 0, wasHidden: false };

// covers: AC-W6 (spec 0023.1)
it("says how long the first text took, in seconds", () => {
  expect(firstTextSeconds(paint)).toBe("1.2");
  expect(firstTextSeconds({ ...paint, paintedAt: 62 })).toBe("0.06");
});

it("counts from the visit when the page was prepared before it", () => {
  expect(
    firstTextSeconds({ ...paint, paintedAt: 31_200, activatedAt: 30_000 }),
  ).toBe("1.2");
});

it("says nothing when the number would be untrue", () => {
  expect(firstTextSeconds({ ...paint, wasHidden: true })).toBeNull();
  expect(firstTextSeconds({ ...paint, activatedAt: 5000 })).toBeNull();
  expect(firstTextSeconds({ ...paint, paintedAt: 0 })).toBeNull();
  expect(firstTextSeconds({ ...paint, paintedAt: NaN })).toBeNull();
});
