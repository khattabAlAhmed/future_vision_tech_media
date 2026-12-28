import { describe, expect, it, vi } from "vitest";

vi.mock("@/components/motion/motion-store", () => ({
  readLevel: () => "full",
}));
const { pullFrames } = await import("./gate-engine");

describe("the pull of the strip", () => {
  // covers: AC-V12 (spec 0023.7)
  it.each([
    [0, 1],
    [1, 5],
    [5, 0],
  ])(
    "goes from frame %i to frame %i, in order and to its place",
    (from, to) => {
      const frames = pullFrames(from, to);
      const offsets = frames.map(({ offset }) => offset as number);
      expect(offsets).toEqual(offsets.toSorted((a, b) => a - b));
      expect([offsets[0], offsets.at(-1)]).toEqual([0, 1]);
      const places = frames.map(({ transform }) =>
        Number(/calc\((-?[\d.]+)/.exec(String(transform))?.[1]),
      );
      expect(places[0]).toBeCloseTo(-from);
      expect(places.at(-1)).toBeCloseTo(-to);
      // A little too far, but never as far as another frame.
      const past = places.map((place) => -place - to);
      expect(
        Math.max(...past.map((p) => p * Math.sign(to - from))),
      ).toBeLessThan(0.1);
    },
  );
});
