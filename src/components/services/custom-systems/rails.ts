import type { Box, Point } from "../shared/pictures";
import type { Machine } from "./pictures";

// The way of the light through the machine (spec 0023.5, AC-C3): from the
// button straight to the nearest rail, and then along the rails from bay to
// bay, always the shortest way. Pure. The rails and the bays are in
// pictures.ts; everything here is measured in widths of the machine.

const apart = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The point of a stretch of rail that is nearest to another point. */
function nearestOn(point: Point, [from, to]: readonly [Point, Point]): Point {
  const [x, y] = [to[0] - from[0], to[1] - from[1]];
  const along =
    ((point[0] - from[0]) * x + (point[1] - from[1]) * y) / (x * x + y * y);
  const t = Math.min(1, Math.max(0, along));
  return [from[0] + x * t, from[1] + y * t];
}

/** Whether a rail ends at the edge of a bay. */
const touches = ([left, top, right, bottom]: Box, [x, y]: Point) => {
  const slack = 0.002;
  return (
    x > left - slack &&
    x < right + slack &&
    y > top - slack &&
    y < bottom + slack
  );
};

export interface RailMap {
  machine: Pick<Machine, "avif" | "bays" | "strip" | "rails">;
  /** The middle of the button, from 0 to 1 of the machine's picture. */
  button: Point;
  /** The first bay is on the right. The picture is the same. */
  isRtl: boolean;
}

/** The ways to each of these bays, one after another, in machine widths. */
export function waysTo(
  stops: readonly number[],
  { machine, button, isRtl }: RailMap,
): Point[][] {
  const high = machine.avif.height / machine.avif.width;
  const flat = ([x, y]: Point): Point => [x, y * high];
  const boxes = [...machine.bays, machine.strip].map(
    ([left, top, right, bottom]): Box =>
      isRtl
        ? [1 - right, top * high, 1 - left, bottom * high]
        : [left, top * high, right, bottom * high],
  );
  const rails = machine.rails.map(
    ([from, to]) => [flat(from), flat(to)] as const,
  );

  // Every point with the points one can go to from it.
  const map = new Map<string, { at: Point; next: Set<string> }>();
  const add = (at: Point) => {
    const key = at.join();
    const known = map.get(key) ?? { at, next: new Set<string>() };
    map.set(key, known);
    return { key, next: known.next };
  };
  const link = (a: Point, b: Point) => {
    const [from, to] = [add(a), add(b)];
    from.next.add(to.key);
    to.next.add(from.key);
  };
  for (const [from, to] of rails) link(from, to);
  const ends = [...map.values()].map(({ at }) => at);
  const middles = boxes.map((box): Point => {
    const middle: Point = [(box[0] + box[2]) / 2, (box[1] + box[3]) / 2];
    for (const end of ends) if (touches(box, end)) link(middle, end);
    return middle;
  });
  const start = flat(button);
  const [foot] = rails
    .map((rail) => ({ rail, at: nearestOn(start, rail) }))
    .toSorted((a, b) => apart(start, a.at) - apart(start, b.at));
  if (foot) {
    link(start, foot.at);
    for (const end of foot.rail) link(foot.at, end);
  }

  /** The shortest way between two points of the map. */
  function way(from: Point, to: Point): Point[] {
    const goal = to.join();
    const done = new Set<string>();
    const best = new Map([[from.join(), { far: 0, points: [from] }]]);
    for (;;) {
      const [near] = [...best]
        .filter(([key]) => !done.has(key))
        .toSorted(([, a], [, b]) => a.far - b.far);
      if (!near) return [from, to];
      const [key, { far, points }] = near;
      if (key === goal) return points;
      done.add(key);
      const here = map.get(key);
      for (const next of here?.next ?? []) {
        const there = map.get(next)?.at;
        if (!here || !there) continue;
        const sum = far + apart(here.at, there);
        if (sum < (best.get(next)?.far ?? Infinity))
          best.set(next, { far: sum, points: [...points, there] });
      }
    }
  }

  const places = stops
    .map((stop) => middles[stop])
    .filter((place) => place !== undefined);
  return places.map((place, i) => way(places[i - 1] ?? start, place));
}

/** How long a way is, in machine widths. */
export const lengthOf = (way: readonly Point[]): number =>
  way
    .slice(1)
    .reduce((sum, point, i) => sum + apart(way[i] ?? point, point), 0);
