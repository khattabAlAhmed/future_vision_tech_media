import { describe, expect, it } from "vitest";

import {
  bentLine,
  lineBeside,
  lineNames,
  routeLines,
  type Point,
  type RoutePlaces,
} from "./route-lines";

/** The first and the last point of a path. */
const endsOf = (path: string) => {
  const points = path.match(/-?[\d.]+ -?[\d.]+(?=[MLA]|$)/g) ?? [];
  return [points[0], points.at(-1)].map((text) =>
    (text ?? "").split(" ").map(Number),
  );
};

/** On a wide screen, read from the left. */
const lying: RoutePlaces = {
  dir: 1,
  start: [18, 300],
  live: [1200, 300],
  firstA: [420, 225],
  lastA: [900, 225],
  firstB: [420, 375],
  firstUpdate: [70, 700],
  lastUpdate: [860, 700],
  nameA: 210,
  nameB: 360,
  updates: 560,
};
/** The same map read from the right. */
const flip = ([x, y]: Point): Point => [1300 - x, y];
const mirrored: RoutePlaces = {
  ...lying,
  dir: -1,
  start: flip(lying.start),
  live: flip(lying.live),
  firstA: flip(lying.firstA),
  lastA: flip(lying.lastA),
  firstB: flip(lying.firstB),
  firstUpdate: flip(lying.firstUpdate),
  lastUpdate: flip(lying.lastUpdate),
};
const columns: RoutePlaces = {
  ...lying,
  start: [62, 20],
  firstA: [62, 260],
  lastA: [62, 640],
  firstB: [420, 260],
  live: [62, 900],
  firstUpdate: [62, 1120],
  lastUpdate: [62, 1500],
  nameA: 180,
  nameB: 180,
};
const phone: RoutePlaces = {
  ...columns,
  firstB: [62, 900],
  live: [62, 1500],
  firstUpdate: [62, 1700],
  lastUpdate: [62, 2100],
  nameB: 800,
};

describe("a bent line", () => {
  it("turns its corners as arcs and keeps its ends", () => {
    const path = bentLine(
      [
        [0, 0],
        [100, 0],
        [100, 100],
      ],
      20,
    );
    expect(path).toBe(
      "M0.0 0.0L80.0 0.0A20.0 20.0 0 0 1 100.0 20.0L100.0 100.0",
    );
  });

  it("never turns wider than its sides allow, and skips a repeated point", () => {
    expect(
      bentLine(
        [
          [0, 0],
          [0, 0],
          [10, 0],
          [10, 100],
        ],
        40,
      ),
    ).toBe("M0.0 0.0L5.0 0.0A5.0 5.0 0 0 1 10.0 5.0L10.0 100.0");
  });

  it("runs beside another at the same distance all the way", () => {
    const points: Point[] = [
      [0, 0],
      [100, 0],
      [100, 100],
    ];
    expect(lineBeside(points, 5)).toEqual([
      [0, 5],
      [95, 5],
      [95, 100],
    ]);
  });
});

describe.each([
  ["lying", lying],
  ["lying, read from the right", mirrored],
  ["standing in two columns", columns],
  ["standing on a phone", phone],
])("the route %s", (_, places) => {
  const lines = routeLines(places);

  // covers: AC-M8 (spec 0023.3)
  it("goes from the start to the stores, and from them to the updates", () => {
    const near = (point: number[] | undefined, place: Point) => {
      expect(Math.abs((point?.[0] ?? NaN) - place[0])).toBeLessThan(40);
      expect(Math.abs((point?.[1] ?? NaN) - place[1])).toBeLessThan(6);
    };
    for (const name of ["a", "b"] as const) {
      const [first, last] = endsOf(lines[name]);
      near(first, places.start);
      near(last, places.live);
    }
    for (const name of ["afterA", "afterB"] as const)
      for (const end of endsOf(lines[name])) near(end, places.live);
  });

  // covers: AC-M8
  it("has no broken number, and no two lines the same", () => {
    const all = lineNames.map((name) => lines[name]);
    for (const line of all) expect(line).not.toMatch(/NaN|Infinity/);
    expect(new Set(all).size).toBe(4);
  });
});

describe("the two reading directions", () => {
  // covers: AC-M8
  it("mirror each other", () => {
    const [ltr, rtl] = [routeLines(lying).a, routeLines(mirrored).a];
    const across = (path: string) =>
      endsOf(path).map((point) => [1300 - (point[0] ?? 0), point[1]]);
    expect(across(rtl)).toEqual(endsOf(ltr));
  });
});
