import { describe, expect, it } from "vitest";

import {
  firstLetters,
  lettersReducer,
  readingOf,
  type LettersAction,
} from "./letters-state";
import { thickness } from "./names";

const after = (...actions: LettersAction[]) =>
  actions.reduce(lettersReducer, firstLetters);

describe("the two names", () => {
  // covers: AC-B7 (spec 0023.6)
  it("are drawn together, apart and in the middle thickness at first", () => {
    expect(firstLetters).toMatchObject({ isReady: false, isLaid: false });
    expect(readingOf(firstLetters)).toBe("together");
  });

  // covers: AC-B7
  it("are never laid over each other in a ready made font", () => {
    const ready = after(
      { type: "lay", isLaid: true },
      { type: "write", isReady: true },
    );
    expect(ready).toMatchObject({ isReady: true, isLaid: false });
    expect(readingOf(ready)).toBe("ready");
    const laid = lettersReducer(ready, { type: "lay", isLaid: true });
    expect(laid).toMatchObject({ isReady: false, isLaid: true });
    expect(readingOf(laid)).toBe("matched");
  });

  it("stay within the thickness they are drawn for", () => {
    const at = (value: number) =>
      after({ type: "thickness", thickness: value }).thickness;
    expect(at(0)).toBe(thickness.min);
    expect(at(9)).toBe(thickness.max);
    expect(at(0.3)).toBe(0.3);
  });

  it("show one thing in common, until it is pressed again", () => {
    const shown = after({ type: "fact", fact: "dots" });
    expect(shown.fact).toBe("dots");
    expect(lettersReducer(shown, { type: "fact", fact: "dots" }).fact).toBe(
      null,
    );
    expect(lettersReducer(shown, { type: "fact", fact: "circle" }).fact).toBe(
      "circle",
    );
  });

  it("start again for a new visit", () => {
    expect(after({ type: "lay", isLaid: true }, { type: "reset" })).toEqual(
      firstLetters,
    );
  });
});
