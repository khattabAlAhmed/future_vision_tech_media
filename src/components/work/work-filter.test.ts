import { describe, expect, it } from "vitest";

import { choiceQuery, matches, parseChoice } from "./work-filter-logic";

// Spec 0013, AC-2.

const sides = [
  { value: "built", label: "Built" },
  { value: "seen", label: "Seen" },
];
const sectors = [
  { value: "health", label: "Health" },
  { value: "charity", label: "Charity" },
];

describe("parseChoice", () => {
  // covers: AC-2
  it("reads the side and sector the page offers", () => {
    expect(parseChoice("?side=seen&sector=health", sides, sectors)).toEqual({
      side: "seen",
      sector: "health",
    });
  });

  // covers: AC-2
  it("ignores values the page does not offer", () => {
    expect(parseChoice("?side=other&sector=retail", sides, sectors)).toEqual({
      side: null,
      sector: null,
    });
    expect(parseChoice("", sides, sectors)).toEqual({
      side: null,
      sector: null,
    });
  });
});

describe("choiceQuery", () => {
  // covers: AC-2
  it("writes only the chosen values", () => {
    expect(choiceQuery({ side: "built", sector: "charity" })).toBe(
      "?side=built&sector=charity",
    );
    expect(choiceQuery({ side: null, sector: "health" })).toBe(
      "?sector=health",
    );
    expect(choiceQuery({ side: null, sector: null })).toBe("");
  });

  it("round trips through parseChoice", () => {
    const choice = { side: "seen", sector: "charity" };
    expect(parseChoice(choiceQuery(choice), sides, sectors)).toEqual(choice);
  });
});

describe("matches", () => {
  const item = { slug: "a", sides: ["built", "seen"], sectors: ["health"] };

  // covers: AC-2
  it("keeps an item that fits every chosen value", () => {
    expect(matches(item, { side: null, sector: null })).toBe(true);
    expect(matches(item, { side: "seen", sector: "health" })).toBe(true);
  });

  // covers: AC-2
  it("drops an item that misses one chosen value", () => {
    expect(matches(item, { side: "seen", sector: "charity" })).toBe(false);
    expect(
      matches({ ...item, sides: ["built"] }, { side: "seen", sector: null }),
    ).toBe(false);
  });
});
