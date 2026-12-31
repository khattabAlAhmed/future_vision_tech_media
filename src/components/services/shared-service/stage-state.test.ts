import { describe, expect, it } from "vitest";

import { stageFilms } from "./films";
import {
  ease,
  loadOrder,
  momentAt,
  nearestStage,
  placeAt,
  restFrames,
  stageFrames,
  trackAt,
} from "./stage-state";

const rests = [0, 6, 12, 18, 24, 30];
const counts = Array.from({ length: 11 }, (_, i) => i + 2);

describe("the frames the stages rest at", () => {
  // covers: AC-I6 (spec 0023.9)
  it.each([
    [3, [0, 12, 18, 30]],
    [4, [0, 6, 18, 24, 30]],
    [5, rests],
    [6, [0, 6, 12, 15, 18, 24, 30]],
    [7, [0, 6, 9, 12, 18, 21, 24, 30]],
    [8, [0, 3, 6, 12, 15, 18, 24, 27, 30]],
  ])("are the film's own rests for %i stages", (count, frames) => {
    expect(stageFrames(count, rests)).toEqual(frames);
  });

  // covers: AC-I6
  it("go from the empty base to the end, and no two stages share one", () => {
    const films = Object.values(stageFilms).map((film) => film.rests);
    for (const own of [rests, ...films])
      for (const count of counts) {
        const frames = stageFrames(count, own);
        expect(frames).toHaveLength(count + 1);
        expect(frames[0]).toBe(0);
        expect(frames.at(-1)).toBe(own.at(-1));
        expect(new Set(frames).size).toBe(count + 1);
        expect(frames.toSorted((a, b) => a - b)).toEqual(frames);
      }
  });
});

describe("a place on the track", () => {
  // covers: AC-I5
  it("is a moment of the film", () => {
    const frames = stageFrames(3, rests);
    expect(momentAt(0, frames)).toBe(0);
    expect(momentAt(0.5, frames)).toBe(6);
    expect(momentAt(2.5, frames)).toBe(24);
    expect(momentAt(3, frames)).toBe(30);
  });

  // covers: AC-I5
  it("rests over the middle of its stage's column", () => {
    for (const stage of [1, 2, 5]) expect(trackAt(stage)).toBe(stage - 0.5);
    for (const place of [0, 0.4, 1, 2.3, 5])
      expect(placeAt(trackAt(place))).toBeCloseTo(place);
  });

  // covers: AC-I5
  it("has a nearest stage, and the empty base is not one", () => {
    expect([0, 0.4, 1.4, 1.6, 5, 9].map((p) => nearestStage(p, 5))).toEqual([
      1, 1, 1, 2, 5, 5,
    ]);
  });

  it("starts and ends where it should when it moves by itself", () => {
    expect([ease(0), ease(0.5), ease(1)]).toEqual([0, 0.5, 1]);
  });
});

describe("what is asked for first", () => {
  // covers: AC-I16
  it("is the finished piece, then the rests, then every frame once", () => {
    for (const count of [3, 5, 8]) {
      const frames = stageFrames(count, rests);
      const order = loadOrder(frames);
      expect(order.toSorted((a, b) => a - b)).toEqual(
        Array.from({ length: 31 }, (_, i) => i),
      );
      expect(order[0]).toBe(30);
      expect(order.slice(0, count + 1)).toEqual(restFrames(frames));
    }
  });
});
