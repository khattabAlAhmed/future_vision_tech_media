import { describe, expect, it } from "vitest";

import {
  isAtRest,
  jointsOf,
  nearest,
  poseFor,
  restingPlace,
  shortWay,
  standing,
  swing,
  type Pose,
  type Rig,
  type Room,
  type Spot,
} from "./lamp";

const rig: Rig = {
  base: { x: 40, y: 20 },
  arm: 260,
  forearm: 520,
  head: 46,
  bend: 1,
  throwLength: 60,
};
const gap = (a: Spot, b: Spot) => Math.hypot(a.x - b.x, a.y - b.y);
const between = (from: number, to: number, count: number) =>
  Array.from(
    { length: count },
    (_, i) => from + ((to - from) * i) / (count - 1),
  );
/** All over the desk, and some places it cannot reach. */
const eyes = between(-200, 1200, 15).flatMap((x) =>
  between(-100, 900, 11).map((y) => ({ x, y })),
);
const canReach = (eye: Spot, at: Spot) => {
  const look = Math.atan2(at.y - eye.y, at.x - eye.x);
  const far = gap(rig.base, {
    x: eye.x - Math.cos(look) * rig.head,
    y: eye.y - Math.sin(look) * rig.head,
  });
  return (
    far > rig.forearm - rig.arm + 14 && far < (rig.arm + rig.forearm) * 0.99
  );
};

describe("the lamp", () => {
  // covers: AC-A5 (spec 0023.4)
  it("has its two arms joined to its head wherever it is sent", () => {
    for (const eye of eyes)
      for (const bend of [1, -1] as const) {
        const at = { x: eye.x + 40, y: eye.y + 90 };
        const pose = poseFor(rig, { eye, at, bend });
        const { elbow, neck, eye: window } = jointsOf(rig, pose);
        expect(gap(rig.base, elbow)).toBeCloseTo(rig.arm, 6);
        expect(gap(elbow, neck)).toBeCloseTo(rig.forearm, 6);
        expect(gap(neck, window)).toBeCloseTo(rig.head, 6);
        if (canReach(eye, at)) expect(gap(window, eye)).toBeLessThan(0.001);
      }
  });

  // covers: AC-A5
  it("moves its elbow without a jump, however it is pulled", () => {
    const path = Array.from({ length: 600 }, (_, i) => ({
      x: 500 + Math.cos(i / 40) * 420,
      y: 380 + Math.sin(i / 27) * 330,
    }));
    let last: Pose | null = null;
    for (const eye of path) {
      const pose = poseFor(rig, { eye, at: { x: eye.x, y: eye.y + 80 } });
      const next: Pose = last ? nearest(pose, last) : pose;
      if (last)
        expect(
          gap(jointsOf(rig, next).elbow, jointsOf(rig, last).elbow),
        ).toBeLessThan(60);
      last = next;
    }
  });

  // covers: AC-A5
  it("swings to its goal in small steps, and then stands still", () => {
    const goal = poseFor(rig, {
      eye: { x: 700, y: 300 },
      at: { x: 740, y: 200 },
    });
    let now = standing(
      poseFor(rig, { eye: { x: 200, y: 500 }, at: { x: 240, y: 400 } }),
    );
    const aim = nearest(goal, now.pose);
    let frames = 0;
    for (; frames < 240 && !isAtRest(now, aim); frames++) {
      const next = swing(now, aim, 1 / 60);
      const { elbow } = jointsOf(rig, next.pose);
      expect(gap(elbow, jointsOf(rig, now.pose).elbow)).toBeLessThan(45);
      expect(next.pose.every(Number.isFinite)).toBe(true);
      now = next;
    }
    expect(frames).toBeLessThan(180);
    expect(gap(jointsOf(rig, now.pose).eye, { x: 700, y: 300 })).toBeLessThan(
      2,
    );
  });

  it("stays steady when a frame takes very long", () => {
    const from = standing([0, 0, 0, 0, 0]);
    const { pose } = swing(from, [1, 1, 1, 10, 10], 2);
    expect(pose[0]).toBeCloseTo(1, 1);
    expect(pose[3]).toBeCloseTo(10, 0);
  });

  it("turns the short way round", () => {
    expect(shortWay(3, -3)).toBeCloseTo(3 - Math.PI * 2);
    expect(shortWay(0.2, 0.1)).toBeCloseTo(0.2);
  });
});

describe("the lamp's resting place", () => {
  /** Two columns of text with a free way between them. */
  const words = [120, 160, 200, 240, 280].flatMap((top) => [
    { left: 250, top, right: 470, bottom: top + 20 },
    { left: 560, top, right: 780, bottom: top + 20 },
  ]);
  const room: Room = {
    words,
    head: 40,
    arm: 9,
    forearm: 8,
    width: 1000,
    isElbowIn: true,
  };

  // covers: AC-A5
  it("covers no word with its head, even when its wish lies on one", () => {
    for (const eye of [
      { x: 480, y: 250 },
      { x: 520, y: 300 },
      { x: 640, y: 330 },
    ]) {
      const stance = restingPlace(
        rig,
        { eyes: [eye], at: { x: 600, y: 200 } },
        room,
      );
      const { eye: window } = jointsOf(rig, poseFor(rig, stance));
      const covered = words.filter(
        ({ left, top, right, bottom }) =>
          Math.hypot(
            Math.max(left - window.x, 0, window.x - right),
            Math.max(top - window.y, 0, window.y - bottom),
          ) <
          room.head - 0.5,
      );
      expect(covered).toEqual([]);
    }
  });

  it("is exactly its wish where nothing is in the way", () => {
    const eye = { x: 500, y: 500 };
    const free = { ...room, words: [] };
    const stance = restingPlace(
      rig,
      { eyes: [eye], at: { x: 500, y: 600 } },
      free,
    );
    expect(stance).toMatchObject({ eye, bend: 1 });
    expect(stance.tilt).toBeCloseTo(0);
  });

  it("is the same each time it is asked for", () => {
    const wish = { eyes: [{ x: 520, y: 300 }], at: { x: 600, y: 200 } };
    expect(restingPlace(rig, wish, room)).toEqual(
      restingPlace(rig, wish, room),
    );
  });
});
