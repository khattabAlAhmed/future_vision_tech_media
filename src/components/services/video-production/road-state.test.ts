import { describe, expect, it } from "vitest";

import { shotPictures } from "./pictures";
import {
  advertSeconds,
  firstAt,
  frameBox,
  frameShapes,
  lastStage,
  newRoad,
  roadReducer,
  shotAt,
  shotSeconds,
  sidesOf,
  startOf,
  type Road,
  type RoadAction,
} from "./road-state";

const after = (...actions: RoadAction[]): Road =>
  actions.reduce(roadReducer, newRoad);

describe("the stages beside the divider", () => {
  // covers: AC-V8 (spec 0023.7)
  it("are always two neighbours", () => {
    expect(sidesOf(firstAt)).toEqual({
      before: 1,
      after: 2,
      share: expect.closeTo(0.42) as number,
    });
    for (let at = -1; at <= 4; at += 0.01) {
      const { before, after: next, share } = sidesOf(at);
      expect(next).toBe(before + 1);
      expect(before).toBeGreaterThanOrEqual(0);
      expect(next).toBeLessThanOrEqual(lastStage);
      expect(share).toBeGreaterThanOrEqual(0);
      expect(share).toBeLessThanOrEqual(1);
    }
  });

  // covers: AC-V8
  it("fill the frame with one stage at its place, from either side", () => {
    expect(sidesOf(0)).toEqual({ before: 0, after: 1, share: 0 });
    expect(sidesOf(3)).toEqual({ before: 2, after: 3, share: 1 });
    // The second stage, all of it: come to, and about to be left.
    expect(sidesOf(1)).toEqual({ before: 0, after: 1, share: 1 });
    expect(sidesOf(1, true)).toEqual({ before: 1, after: 2, share: 0 });
    expect(sidesOf(3, true)).toEqual({ before: 2, after: 3, share: 1 });
  });
});

describe("the advert", () => {
  // covers: AC-V8
  it("shows the right shot at every moment, and ends", () => {
    let begins = 0;
    shotSeconds.forEach((seconds, shot) => {
      expect(startOf(shot)).toBe(begins);
      for (const time of [
        begins,
        begins + seconds / 2,
        begins + seconds - 0.01,
      ])
        expect(shotAt(time)).toEqual({ shot, ends: begins + seconds });
      begins += seconds;
    });
    expect(begins).toBe(advertSeconds);
    expect(shotAt(advertSeconds)).toBeNull();
    expect(shotAt(-0.1)).toBeNull();
  });

  // covers: AC-V8
  it("goes on by itself only while it plays, and any press ends it", () => {
    const playing = after({ type: "play" }, { type: "roll", shot: 2 });
    expect(playing).toMatchObject({ isPlaying: true, shot: 2 });
    expect(after({ type: "roll", shot: 2 }).shot).toBe(0);
    for (const press of [
      { type: "stop" },
      { type: "shot", shot: 1 },
      { type: "head", at: 1 },
    ] satisfies RoadAction[])
      expect(roadReducer(playing, press).isPlaying).toBe(false);
  });

  // covers: AC-V8
  it("steps from shot to shot when nothing may move, and comes round", () => {
    const step: RoadAction = { type: "step" };
    const shots = [1, 2, 3, 4, 5].map(
      (count) => after(...Array.from({ length: count }, () => step)).shot,
    );
    expect(shots).toEqual([0, 1, 2, 3, 0]);
    expect(after(step).isPlaying).toBe(false);
  });
});

describe("the shape of the final version", () => {
  // covers: AC-V8
  it("goes back to wide when the divider leaves the final stage", () => {
    const tall = after({ type: "frame", frame: 1 });
    expect(roadReducer(tall, { type: "head", at: 3 }).frame).toBe(1);
    expect(roadReducer(tall, { type: "pass", stage: 2 }).frame).toBe(1);
    expect(roadReducer(tall, { type: "head", at: 2.4 }).frame).toBe(0);
  });

  // covers: AC-V8
  it.each([
    ["a wide table", { width: 1000, height: 562.5 }],
    ["a phone", { width: 390, height: 460 }],
  ])("stays inside the picture and near its subject on %s", (_, table) => {
    for (const { focus } of shotPictures)
      frameShapes.forEach(([across, down], frame) => {
        const box = frameBox(table, frame, focus[0]);
        const whole = Math.max(table.width, (table.height * 16) / 9);
        expect(box.left + box.width + box.right).toBeCloseTo(table.width);
        for (const side of [box.left, box.right, -box.picture])
          expect(side).toBeGreaterThanOrEqual(-1e-9);
        expect(box.picture + whole).toBeGreaterThanOrEqual(table.width - 1e-9);
        if (frame === 0) return expect(box.width).toBe(table.width);
        const isCut = (table.height * across) / down < table.width;
        if (isCut) expect(box.width / table.height).toBeCloseTo(across / down);
        const middle = (box.left + box.width / 2 - box.picture) / whole;
        expect(Math.abs(middle - focus[0])).toBeLessThan(0.05);
      });
  });
});
