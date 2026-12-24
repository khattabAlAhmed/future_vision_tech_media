import { describe, expect, it } from "vitest";

import { diveLook, trackProgress } from "./dive";

describe("the scroll into the eye", () => {
  // covers: AC-7
  it("goes nowhere where the hero is one screen tall", () => {
    expect(trackProgress(-400, 810, 810)).toBe(0);
  });

  it("runs from the top of the track to its end", () => {
    expect(trackProgress(0, 1863, 810)).toBe(0);
    expect(trackProgress(-1053, 1863, 810)).toBe(1);
    expect(trackProgress(-1863, 1863, 810)).toBe(1);
  });

  it("fades the text early and ends on the film or on the page", () => {
    for (const hasFilm of [true, false]) {
      expect(diveLook(0, hasFilm)).toEqual({
        dive: 0,
        copy: 1,
        veil: 1,
        end: 0,
        stage: 1,
      });
      expect(diveLook(0.25, hasFilm)).toMatchObject({ copy: 0, end: 0 });
      expect(diveLook(1, hasFilm)).toMatchObject({ dive: 1, copy: 0, end: 1 });
    }
    expect(diveLook(1, true).stage).toBe(1);
    // The stage only goes once it already has the page's colour.
    expect(diveLook(0.9, false).end).toBe(1);
    expect(diveLook(0.9, false).stage).toBeCloseTo(1);
    expect(diveLook(1, false).stage).toBe(0);
  });
});
