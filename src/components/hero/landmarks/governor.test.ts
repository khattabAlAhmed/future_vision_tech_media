import { describe, expect, it } from "vitest";

import { firstScale, leastScale, nextPace, startPace } from "./governor";

const run = (ms: number, frames: number, scale = 1, most = 1.25) => {
  let pace = startPace(scale, most);
  const scales = [scale];
  for (let i = 0; i < frames && !pace.over; i++) {
    pace = nextPace(pace, ms);
    if (pace.scale !== scales.at(-1)) scales.push(pace.scale);
  }
  return { pace, scales };
};

describe("the pace of the live scene", () => {
  // covers: AC-10
  it("draws fewer pixels when frames run long, never under half", () => {
    const { pace, scales } = run(33, 2000);
    expect(pace.scale).toBe(leastScale);
    expect(Math.min(...scales)).toBe(leastScale);
    expect(pace.over).toBe(false);
  });

  // covers: AC-10, AC-12
  it("gives the picture back when it stays slow at the least", () => {
    expect(run(70, 2000).pace.over).toBe(true);
    expect(run(70, 2000).pace.scale).toBe(leastScale);
  });

  it("does not give up over one long stop", () => {
    let pace = startPace(leastScale, 1);
    for (let i = 0; i < 600; i++) pace = nextPace(pace, i % 200 ? 16.7 : 900);
    expect(pace.over).toBe(false);
  });

  it("keeps its sharpness through a short stall, and wins it back", () => {
    let pace = startPace(1, 1);
    for (let i = 0; i < 1200; i++)
      pace = nextPace(pace, i % 200 < 12 ? 50 : 16);
    expect(pace.scale).toBe(1);
    // Something else keeps the chip busy for a while, then stops.
    for (let i = 0; i < 400; i++) pace = nextPace(pace, 34);
    expect(pace.scale).toBeLessThan(0.7);
    for (let i = 0; i < 9000; i++) pace = nextPace(pace, 16.7);
    expect(pace.scale).toBe(1);
  });

  it("holds still at the screen's own speed, and grows when there is room", () => {
    expect(run(16.7, 3000, 1, 1).scales).toEqual([1]);
    expect(run(16.7, 3000, 0.75, 1.25).pace.scale).toBe(1.25);
  });

  it("does not try again what has just run long", () => {
    // Quick up to a scale of 0.9, slow above it.
    let pace = startPace(1.2, 1.25);
    const scales: number[] = [];
    for (let i = 0; i < 6000; i++) {
      pace = nextPace(pace, pace.scale > 0.9 ? 30 : 16.7);
      if (pace.scale !== scales.at(-1)) scales.push(pace.scale);
    }
    expect(Math.min(...scales)).toBeGreaterThan(0.75);
    expect(scales.length).toBeLessThan(12);
  });

  it("starts between three quarters and one and a quarter", () => {
    expect(firstScale(4, 1, 1.25)).toBe(1.25);
    expect(firstScale(11, 1, 1.25)).toBeCloseTo(1);
    expect(firstScale(60, 1, 1.25)).toBe(0.75);
    expect(firstScale(4, 1, 1)).toBe(1);
  });
});
