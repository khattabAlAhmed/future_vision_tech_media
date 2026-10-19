import { afterEach, describe, expect, it, vi } from "vitest";

import {
  cleanups,
  inlineDirection,
  isInViewport,
  seconds,
  track,
} from "./shared";

afterEach(() => {
  vi.unstubAllGlobals();
  cleanups.clear();
});

describe("track", () => {
  // covers: AC-4 (stopFull() runs every cleanup; a piece's own cleanup after it is safe)
  it("registers the cleanup so stopFull() can find it", () => {
    const cleanup = vi.fn();

    const once = track(cleanup);

    expect(cleanups.has(once)).toBe(true);
  });

  it("runs the cleanup once and drops it from the registry", () => {
    const cleanup = vi.fn();
    const once = track(cleanup);

    once();
    once();

    expect(cleanup).toHaveBeenCalledOnce();
    expect(cleanups.size).toBe(0);
  });

  it("keeps other cleanups registered when one runs", () => {
    const first = track(vi.fn());
    const second = track(vi.fn());

    first();

    expect([...cleanups]).toEqual([second]);
  });
});

describe("inlineDirection", () => {
  // covers: AC-14 (x axis motion mirrors in RTL)
  it.each([
    ["ltr", 1],
    ["rtl", -1],
    ["", 1],
  ])("is %j -> %i", (dir, expected) => {
    vi.stubGlobal("document", { documentElement: { dir } });

    expect(inlineDirection()).toBe(expected);
  });
});

describe("isInViewport", () => {
  // covers: AC-8 (an element already painted in the viewport is never hidden to replay)
  const box = (top: number, bottom: number, left = 0, right = 100) =>
    ({
      getBoundingClientRect: () => ({ top, bottom, left, right }),
    }) as unknown as Element;

  const viewport = () =>
    vi.stubGlobal("window", { innerHeight: 800, innerWidth: 400 });

  it.each([
    ["fully inside", box(100, 200), true],
    ["crossing the bottom edge", box(750, 900), true],
    ["crossing the top edge", box(-50, 10), true],
    ["just below the fold", box(800, 900), false],
    ["just above the top", box(-100, 0), false],
    ["off to the inline end", box(100, 200, 400, 500), false],
    ["off to the inline start", box(100, 200, -100, 0), false],
  ])("is %s -> %s", (_, element, expected) => {
    viewport();

    expect(isInViewport(element)).toBe(expected);
  });
});

describe("seconds", () => {
  // covers: AC-13 (tokens are in ms; GSAP takes seconds)
  it("turns token milliseconds into GSAP seconds", () => {
    expect(seconds(450)).toBe(0.45);
  });
});
