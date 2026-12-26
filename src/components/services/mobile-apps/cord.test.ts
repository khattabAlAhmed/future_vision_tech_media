import { describe, expect, it } from "vitest";

import {
  cordPath,
  cutAfter,
  cutCord,
  hangCord,
  lightOn,
  linkCount,
  plugFor,
  pluckCord,
  stepCord,
  stirOf,
  type Cord,
} from "./cord";

const from = { x: 400, y: 120 };
const to = { x: 120, y: 180 };
const floor = 600;
const whole = hangCord(from, to, floor, true);

const after = (cord: Cord, steps: number, isJoined?: boolean): Cord =>
  Array.from({ length: steps }).reduce<Cord>(
    (now) => stepCord(now, isJoined),
    cord,
  );
const gap = ({ links }: Cord) => {
  const [a, b] = [links[cutAfter], links[cutAfter + 1]];
  return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : NaN;
};
const lines = (cord: Cord) => cordPath(cord).match(/M/g)?.length;

describe("the cord", () => {
  // covers: AC-M1 (spec 0023.3)
  it("hangs at rest between its two ends", () => {
    expect(whole.links).toHaveLength(linkCount);
    expect(whole.links[0]).toMatchObject(from);
    expect(whole.links.at(-1)).toMatchObject(to);
    expect(stirOf(whole)).toBeLessThan(0.05);
    const lowest = Math.max(...whole.links.map(({ y }) => y));
    expect(lowest).toBeGreaterThan(Math.max(from.y, to.y));
    expect(lowest).toBeLessThan(floor);
    expect(lines(whole)).toBe(1);
  });

  // covers: AC-M3
  it("falls in two halves when it is cut, and never through the ground", () => {
    const fallen = after(cutCord(whole), 400);
    expect(lines(fallen)).toBe(2);
    expect(gap(fallen)).toBeGreaterThan(whole.reach * 4);
    for (const { x, y } of fallen.links) {
      expect(Number.isFinite(x)).toBe(true);
      expect(y).toBeLessThanOrEqual(floor + whole.reach);
    }
    expect(fallen.links[0]).toMatchObject(from);
    expect(fallen.links.at(-1)).toMatchObject(to);
  });

  // covers: AC-M3
  it("joins again, whole and at rest", () => {
    const joined = after(cutCord(whole), 400).join;
    expect(joined).toBe(0);
    const again = after(after(cutCord(whole), 400), 800, true);
    expect(lines(again)).toBe(1);
    expect(gap(again)).toBeLessThan(whole.reach * 1.5);
    expect(stirOf(again)).toBeLessThan(0.05);
  });

  it("leaves the cord it was given as it was", () => {
    const before = structuredClone(whole);
    stepCord(cutCord(whole));
    expect(whole).toEqual(before);
  });

  it("moves under a hand that is near, and only then", () => {
    const middle = whole.links[8];
    if (!middle) throw new Error("No link");
    const moved = pluckCord(whole, middle, { x: 10, y: 0 });
    expect(moved && stirOf(stepCord(moved))).toBeGreaterThan(0.5);
    expect(pluckCord(whole, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeNull();
    expect(pluckCord(whole, from, { x: 0, y: 0 })?.links[0]).toBe(
      whole.links[0],
    );
  });

  it("carries a light from the phone to the lamp", () => {
    expect(lightOn(whole, 0)?.spot).toEqual(from);
    expect(lightOn(whole, 1)?.spot).toEqual(to);
    const half = lightOn(whole, 0.5)?.spot;
    expect(half && half.x < from.x && half.x > to.x).toBe(true);
  });
});

describe("the plug on the phone", () => {
  const phone = { x: 400, y: 40, width: 300, height: 600 };
  const sheet = { x: 40, y: 20, width: 240, height: 150 };

  it("is on the side the lamp is on", () => {
    expect(plugFor(phone, { x: 100, y: 200 }, sheet).from.x).toBe(385);
    const far = { ...sheet, x: 900 };
    expect(plugFor(phone, { x: 1000, y: 200 }, far).from.x).toBe(715);
  });

  it("is on top when the lamp stands above the phone", () => {
    const { from: top } = plugFor(phone, { x: 100, y: 0 }, sheet);
    expect(top).toEqual({ x: 610, y: 27 });
  });

  it("goes below the sheet when there is little room beside it", () => {
    const near = { ...sheet, width: 300 };
    expect(plugFor(phone, { x: 100, y: 200 }, near).from.y).toBe(186);
    expect(plugFor(phone, { x: 100, y: 200 }, sheet).from.y).toBe(118);
  });
});
