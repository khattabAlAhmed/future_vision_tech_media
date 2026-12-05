import { describe, expect, it } from "vitest";

import { motionTokens } from "@/lib/motion/tokens";

import { facetCentroid, vFacets } from "./geometry";
import { easingFrom, transformPoint, type Vec3 } from "./math";
import {
  assembly,
  assemblyEnd,
  camera,
  drawOrder,
  facetPose,
  flightProgress,
  isSettled,
  markScale,
  pointerOffset,
  scrollProgress,
} from "./moment";

const ease = easingFrom(motionTokens.ease.out);
const still = { x: 0, y: 0 };

/** A facet corner on screen, in pixels from the canvas center (y up). */
function onScreen(point: Vec3, width: number, height: number, model = 0) {
  const facet = vFacets[model];
  if (!facet) throw new Error("no facet");
  const pose = facetPose(facet, model, {
    elapsed: 10,
    open: 0,
    tilt: still,
    ease,
  });
  const world = transformPoint(pose.model, point);
  const clip = transformPoint(camera(width, height).viewProjection, world);
  return [(clip[0] * width) / 2, (clip[1] * height) / 2];
}

describe("assembly", () => {
  it("lasts between 1.2 and 1.6 seconds", () => {
    expect(assemblyEnd).toBeGreaterThanOrEqual(1.2);
    expect(assemblyEnd).toBeLessThanOrEqual(1.6);
  });

  it("staggers each facet's start and lands every facet", () => {
    expect(flightProgress(0, 0, ease)).toBe(0);
    expect(flightProgress(assembly.stagger / 2, 1, ease)).toBe(0);
    expect(flightProgress(assembly.stagger * 2, 1, ease)).toBeGreaterThan(0);
    vFacets.forEach((_, index) => {
      expect(flightProgress(assemblyEnd, index, ease)).toBe(1);
    });
  });

  it("starts each facet far back and invisible, and lands it in place", () => {
    vFacets.forEach((facet, index) => {
      const [cx, cy] = facetCentroid(facet);
      const start = facetPose(facet, index, {
        elapsed: 0,
        open: 0,
        tilt: still,
        ease,
      });
      expect(start.fade).toBe(0);
      expect(transformPoint(start.model, [cx, cy, 0])[2]).toBeLessThan(-5);

      const end = facetPose(facet, index, {
        elapsed: assemblyEnd,
        open: 0,
        tilt: still,
        ease,
      });
      expect(end.fade).toBe(1);
      const landed = transformPoint(end.model, [cx, cy, 0]);
      expect(landed[0]).toBeCloseTo(cx * Math.cos(0.22), 1);
      expect(landed[1]).toBeCloseTo(cy, 5);
      expect(Math.abs(landed[2])).toBeLessThan(0.3);
    });
  });
});

describe("camera", () => {
  it("sizes the V's half width to markScale of the shorter side", () => {
    for (const [width, height] of [
      [1600, 900],
      [390, 844],
      [800, 800],
    ] as const) {
      // The V's outer top corner sits at x = -1, folded slightly toward the
      // camera, so it lands a little wider than the flat mark.
      const [x] = onScreen([-1, 0.925, 0], width, height);
      const expected = markScale * Math.min(width, height);
      expect(Math.abs(x ?? 0)).toBeGreaterThan(expected * 0.9);
      expect(Math.abs(x ?? 0)).toBeLessThan(expected * 1.1);
    }
  });

  it("keeps the V centered", () => {
    const [x] = onScreen([0, -0.925, 0], 1200, 700);
    expect(x).toBeCloseTo(0, 3);
  });
});

describe("scroll opening", () => {
  it("measures how far the hero has left the top of the viewport", () => {
    expect(scrollProgress(100, 800)).toBe(0);
    expect(scrollProgress(0, 800)).toBe(0);
    expect(scrollProgress(-400, 800)).toBe(0.5);
    expect(scrollProgress(-2000, 800)).toBe(1);
    expect(scrollProgress(-10, 0)).toBe(0);
  });

  it("moves each wing out to its own side and fades it at the end", () => {
    vFacets.forEach((facet, index) => {
      const [cx, cy] = facetCentroid(facet);
      const pose = (open: number) =>
        facetPose(facet, index, { elapsed: 10, open, tilt: still, ease });
      const closed = transformPoint(pose(0).model, [cx, cy, 0]);
      const opened = transformPoint(pose(0.6).model, [cx, cy, 0]);
      expect(Math.sign(opened[0] - closed[0])).toBe(facet.side);
      expect(opened[2]).toBeGreaterThan(closed[2]);
      expect(pose(0.3).fade).toBe(1);
      expect(pose(1).fade).toBe(0);
    });
  });
});

describe("pointer", () => {
  const rect = { left: 100, top: 50, width: 400, height: 200 };

  it("maps the pointer to -1 to 1 from the center, y up", () => {
    expect(pointerOffset(300, 150, rect)).toEqual({ x: 0, y: 0 });
    expect(pointerOffset(100, 50, rect)).toEqual({ x: -1, y: 1 });
    expect(pointerOffset(500, 250, rect)).toEqual({ x: 1, y: -1 });
    expect(pointerOffset(9000, -9000, rect)).toEqual({ x: 1, y: 1 });
    expect(pointerOffset(1, 1, { ...rect, width: 0 })).toEqual({ x: 0, y: 0 });
  });

  it("tilts the V toward the pointer by a few degrees at most", () => {
    const facet = vFacets[3];
    if (!facet) throw new Error("no facet");
    const at = (tilt: { x: number; y: number }) =>
      transformPoint(
        facetPose(facet, 3, { elapsed: 10, open: 0, tilt, ease }).model,
        [1, 0.925, 0],
      );
    const level = at(still);
    const tilted = at({ x: 1, y: 0 });
    // Turning about y toward a pointer on the right pushes the right wing back.
    expect(tilted[2]).toBeLessThan(level[2]);
    expect(Math.abs(tilted[0] - level[0])).toBeLessThan(0.2);
  });
});

describe("drawOrder and settling", () => {
  it("draws the farthest facet first", () => {
    const models = vFacets.map(
      (facet, index) =>
        facetPose(facet, index, { elapsed: 0.2, open: 0, tilt: still, ease })
          .model,
    );
    const order = drawOrder(models);
    expect([...order].sort()).toEqual(vFacets.map((_, index) => index));
    const depth = order.map((index) => {
      const facet = vFacets[index];
      const model = models[index];
      if (!facet || !model) throw new Error("missing");
      return transformPoint(model, [...facetCentroid(facet), 0])[2];
    });
    expect(depth).toEqual([...depth].sort((a, b) => a - b));
  });

  it("settles only once landed and the tilt has caught up", () => {
    expect(isSettled(0.5, still, still)).toBe(false);
    expect(isSettled(assemblyEnd, still, still)).toBe(true);
    expect(isSettled(assemblyEnd, still, { x: 0.5, y: 0 })).toBe(false);
  });
});
