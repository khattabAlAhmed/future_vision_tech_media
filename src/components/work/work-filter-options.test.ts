import { describe, expect, it } from "vitest";

import type { WorkItem } from "./work-card";
import { filterOptions } from "./work-filter-logic";

// Spec 0013, AC-2: filter values come from the content.

const item = (over: Partial<WorkItem>): WorkItem => ({
  slug: "a",
  title: "A",
  summary: null,
  year: null,
  coverImage: null,
  sides: [],
  sectors: [],
  clientName: null,
  ...over,
});
const labels = { built: "Built", seen: "Seen" };

describe("filterOptions", () => {
  // covers: AC-2
  it("offers only sides and sectors that have work, without repeats", () => {
    const options = filterOptions(
      [
        item({
          slug: "a",
          sides: ["seen"],
          sectors: [{ slug: "health", title: "Health" }],
        }),
        item({
          slug: "b",
          sides: ["seen"],
          sectors: [{ slug: "health", title: "Health" }],
        }),
      ],
      labels,
    );
    expect(options.sides).toEqual([{ value: "seen", label: "Seen" }]);
    expect(options.sectors).toEqual([{ value: "health", label: "Health" }]);
  });

  it("keeps the side order fixed: built, then seen", () => {
    const options = filterOptions([item({ sides: ["seen", "built"] })], labels);
    expect(options.sides.map((side) => side.value)).toEqual(["built", "seen"]);
  });
});
