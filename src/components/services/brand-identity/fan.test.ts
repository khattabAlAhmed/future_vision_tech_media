import { describe, expect, it } from "vitest";

import { fanPanes, hasOwnPane, litPanes } from "./fan";
import { fanPictures } from "./pictures";

const total = fanPictures.panes.length;

describe("the window beside the steps", () => {
  // covers: AC-B10 (spec 0023.6)
  it.each([1, 2, 3, 5, 6, 7, 8, 12])("goes with %i stages", (count) => {
    const lit = Array.from({ length: count + 1 }, (_, i) =>
      litPanes(i - 1, count),
    );
    expect(lit[0]).toBe(0);
    expect(lit.at(-1)).toBe(total);
    expect(lit).toEqual(lit.toSorted((a, b) => a - b));
    // The first stage always lights something.
    expect(lit[1]).toBeGreaterThan(0);
  });

  // covers: AC-B10
  it("lights one pane for each of six stages, and only then they are buttons", () => {
    expect([0, 1, 2, 3, 4, 5].map((i) => litPanes(i, 6))).toEqual([
      1, 2, 3, 4, 5, 6,
    ]);
    expect([5, 6, 7].map(hasOwnPane)).toEqual([false, true, false]);
  });

  it("begins at the side where a line begins", () => {
    const centers = (locale: "ar" | "en") =>
      fanPanes(locale).map(({ center: [x] }) => x);
    expect(centers("en")).toEqual(centers("en").toSorted((a, b) => a - b));
    expect(centers("ar")).toEqual(centers("en").toReversed());
    expect(fanPanes("ar")[0]?.picture).toBe(fanPictures.panes.at(-1));
  });
});
