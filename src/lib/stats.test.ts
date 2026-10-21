import { describe, expect, it } from "vitest";

import { buildStats } from "./stats";

describe("buildStats", () => {
  // covers: AC-13 (spec 0009)
  it("maps the shared numbers for the proof line and StatRow", () => {
    expect(
      buildStats({ projects: 12, yearsExperience: 5, clients: 9 }),
    ).toEqual({ projects: 12, years: 5, clients: 9 });
  });

  it("keeps a zero", () => {
    expect(buildStats({ projects: 0, yearsExperience: 0, clients: 0 })).toEqual(
      { projects: 0, years: 0, clients: 0 },
    );
  });

  // covers: AC-13 (spec 0009)
  it("is null unless all three are set", () => {
    expect(buildStats(null)).toBeNull();
    expect(
      buildStats({ projects: 12, yearsExperience: null, clients: 9 }),
    ).toBeNull();
  });
});
