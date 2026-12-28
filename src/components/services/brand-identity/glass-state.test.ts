import { describe, expect, it } from "vitest";

import { contrast, nameOn } from "./color";
import {
  clearFrom,
  glassColors,
  glassNames,
  groups,
  suggestions,
  type Glasses,
} from "./glass";
import {
  checkName,
  closePair,
  firstGlass,
  glassReducer,
  type GlassAction,
  type GlassState,
} from "./glass-state";
import { windowNames } from "./pictures";
import { fill, sentenceOf, stillWords } from "./sentence";
import { identityWords } from "./words";

const after = (state: GlassState, ...actions: GlassAction[]) =>
  actions.reduce(glassReducer, state);
const distinct = ({ a, b, c }: Glasses) => new Set([a, b, c]).size;

const everyMove: readonly GlassAction[] = [
  ...groups.map((group) => ({ type: "group", group }) as const),
  ...glassNames.map((glass) => ({ type: "glass", glass }) as const),
  ...groups.flatMap((group) =>
    glassNames.map((glass) => ({ type: "glass", glass, group }) as const),
  ),
  ...windowNames.map((shape) => ({ type: "shape", shape }) as const),
  { type: "suggest" },
];

describe("the glass of the window", () => {
  // covers: AC-B2 (spec 0023.6)
  it("is never the same in two colours, whatever the order", () => {
    // Every set that can be reached, and every move from each of them.
    const seen = new Set<string>();
    const open = [firstGlass];
    for (let state = open.pop(); state; state = open.pop()) {
      const { a, b, c } = state.identity;
      const key = [a, b, c, state.group].join();
      if (seen.has(key)) continue;
      seen.add(key);
      expect(distinct(state.identity)).toBe(3);
      for (const move of everyMove) open.push(after(state, move));
    }
    // Eight pieces in three places, for each colour that may be chosen.
    expect(seen.size).toBe(8 * 7 * 6 * 3);
  });

  // covers: AC-B2
  it("changes places with the colour that already has it", () => {
    const { identity, told } = after(firstGlass, {
      type: "glass",
      glass: "sea",
    });
    expect(identity).toMatchObject({ a: "sea", b: "honey", c: "ruby" });
    expect(told).toEqual({ kind: "color", group: "a", glass: "sea" });
  });

  // covers: AC-B2
  it("goes to the colour it is dropped on, which is then the chosen one", () => {
    const state = after(firstGlass, {
      type: "glass",
      glass: "plum",
      group: "c",
    });
    expect(state.identity.c).toBe("plum");
    expect(state.group).toBe("c");
  });

  it("says nothing new when nothing changed", () => {
    const same = after(firstGlass, { type: "glass", glass: "ruby" });
    expect(same.told).toEqual(firstGlass.told);
    expect(after(firstGlass, { type: "shape", shape: "branch" })).toBe(
      firstGlass,
    );
  });

  // covers: AC-B2
  it("takes every suggestion in turn, and each one changes something", () => {
    let state = firstGlass;
    const told: string[] = [];
    for (let i = 0; i < suggestions.length * 2; i++) {
      const next = after(state, { type: "suggest" });
      expect(next.identity).not.toEqual(state.identity);
      state = next;
      told.push(groups.map((group) => state.identity[group]).join());
    }
    expect(new Set(told).size).toBe(suggestions.length);
  });

  it("starts again for a new visit", () => {
    const used = after(
      firstGlass,
      { type: "shape", shape: "flower" },
      { type: "suggest" },
      { type: "reset" },
    );
    expect(used).toEqual(firstGlass);
  });
});

describe("a suggestion", () => {
  // covers: AC-B4
  it("has a clear name and three colours that are told apart", () => {
    for (const set of suggestions) {
      expect(checkName(set.a).isClear).toBe(true);
      expect(closePair(set)).toBeNull();
    }
  });
});

describe("the check of the name", () => {
  // covers: AC-B4
  it("is clear from the limit on, and weak under it", () => {
    const checks = glassNames.map((glass) => ({
      glass,
      real: contrast(glassColors[glass], nameOn(glassColors[glass])),
      ...checkName(glass),
    }));
    for (const { real, ratio, isClear } of checks) {
      expect(isClear).toBe(real >= clearFrom);
      expect(Number(ratio)).toBeLessThanOrEqual(real);
      expect(ratio).toMatch(/^\d+\.\d$/);
    }
    // Both words are there to be seen.
    expect(checks.some(({ isClear }) => isClear)).toBe(true);
    expect(checks.some(({ isClear }) => !isClear)).toBe(true);
  });
});

describe.each(["ar", "en"] as const)("the sentence in %s", (locale) => {
  const { bench } = identityWords[locale].room;

  // covers: AC-B2, AC-B4
  it("names what changed, and leaves no place unfilled", () => {
    for (const move of everyMove) {
      const state = after(firstGlass, move);
      const text = sentenceOf(state, bench);
      expect(text).not.toMatch(/[{}]|undefined/);
      if (state.told.kind === "color") {
        expect(text).toContain(bench.groups[state.told.group]);
        expect(text).toContain(bench.glass[state.told.glass]);
      }
      if (state.told.kind === "shape")
        expect(text).toContain(bench.shapes[state.told.shape]);
    }
  });

  // covers: AC-B5
  it("claims only what changed where the room's picture cannot", () => {
    const still = stillWords(bench);
    expect(still.invite).toBe(bench.still.invite);
    for (const move of everyMove) {
      const state = after(firstGlass, move);
      const text = sentenceOf(state, still);
      expect(text).not.toMatch(/[{}]|undefined/);
      if (state.told.kind === "color" || state.told.kind === "shape") {
        expect(text).not.toBe(sentenceOf(state, bench));
        expect(text).not.toMatch(/اللافتة|البطاقة|العلبة|sign|card|box/);
      } else expect(text).toBe(sentenceOf(state, bench));
    }
  });

  // covers: AC-B4
  it("names two colours that are too close", () => {
    const near = after(firstGlass, {
      type: "glass",
      glass: "coral",
      group: "b",
    });
    const pair = closePair(near.identity);
    const text = sentenceOf(near, bench);
    if (pair)
      expect(text).toContain(
        fill(bench.say.near, {
          x: bench.glass[pair[0]],
          y: bench.glass[pair[1]],
        }),
      );
    const close = after(
      firstGlass,
      { type: "glass", glass: "night", group: "b" },
      { type: "glass", glass: "plum", group: "c" },
    );
    expect(closePair(close.identity)).toEqual(["night", "plum"]);
    expect(sentenceOf(close, bench)).toContain(bench.glass.plum);
  });
});
