// The lines of the route map (spec 0023.3, AC-M8), through the middles of the
// stops as the browser laid them out. route-engine.ts measures and draws.

/** From the top left of the map. */
export type Point = readonly [x: number, y: number];

/** The two stores before the launch, and after it. */
export const lineNames = ["b", "a", "afterB", "afterA"] as const;
export type LineName = (typeof lineNames)[number];

export interface RoutePlaces {
  /** 1 where lines are read from the left, -1 from the right. */
  dir: 1 | -1;
  start: Point;
  live: Point;
  /** The first and the last stop of App Store, the first of Google Play. */
  firstA: Point;
  lastA: Point;
  firstB: Point;
  /** The first and the last update after the launch. */
  firstUpdate: Point;
  lastUpdate: Point;
  /** How far down the stores' names and the heading of the updates begin. */
  nameA: number;
  nameB: number;
  updates: number;
}

/** The lines are this thick in sections.css, and run edge to edge. */
const thick = 11;
const half = thick / 2;

const fixed = (value: number) => value.toFixed(1);
const length = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** The point `far` from `a` on the way to `b`. */
const toward = (a: Point, b: Point, far: number): string => {
  const share = far / length(a, b);
  return `${fixed(a[0] + (b[0] - a[0]) * share)} ${fixed(a[1] + (b[1] - a[1]) * share)}`;
};

/**
 * A line through points with its corners turned as arcs. A line that runs
 * `aside` from another turns around the same middle, so the two stay side by
 * side through a bend.
 */
export function bentLine(
  points: readonly Point[],
  radius = 40,
  aside = 0,
): string {
  const way = points.filter((point, i) => {
    const before = points[i - 1];
    return !before || length(point, before) > 0.5;
  });
  return way
    .map((point, i) => {
      const [before, next] = [way[i - 1], way[i + 1]];
      if (!before) return `M${fixed(point[0])} ${fixed(point[1])}`;
      if (!next) return `L${fixed(point[0])} ${fixed(point[1])}`;
      const [inX, inY] = [point[0] - before[0], point[1] - before[1]];
      const [outX, outY] = [next[0] - point[0], next[1] - point[1]];
      const turn = inX * outY - inY * outX;
      const bend = Math.tan(
        Math.atan2(Math.abs(turn), inX * outX + inY * outY) / 2,
      );
      if (bend < 0.01) return "";
      const cut = Math.min(
        (radius - aside * Math.sign(turn)) * bend,
        length(point, before) / 2,
        length(point, next) / 2,
      );
      const arc = fixed(cut / bend);
      return `L${toward(point, before, cut)}A${arc} ${arc} 0 0 ${turn > 0 ? 1 : 0} ${toward(point, next, cut)}`;
    })
    .join("");
}

/** The same line moved sideways, so two can run beside each other. */
export function lineBeside(points: readonly Point[], far: number): Point[] {
  const sides = points.slice(1).map((point, i): Point => {
    const before = points[i] ?? point;
    const long = length(point, before) || 1;
    return [-(point[1] - before[1]) / long, (point[0] - before[0]) / long];
  });
  return points.map(([x, y], i) => {
    const a = sides[Math.max(0, i - 1)] ?? [0, 0];
    const b = sides[Math.min(sides.length - 1, i)] ?? a;
    const scale = far / (1 + a[0] * b[0] + a[1] * b[1]);
    return [x + scale * (a[0] + b[0]), y + scale * (a[1] + b[1])];
  });
}

interface Ways {
  a: readonly Point[];
  b: readonly Point[];
  /** The one way of the updates. Both stores run beside it. */
  after: readonly Point[];
}

/** On a wide screen: along the reading direction, then back underneath. */
function lyingWays(places: RoutePlaces): Ways {
  const { dir, start, live, firstA, firstB, firstUpdate, updates } = places;
  const [x, y] = start;
  const out = x + dir * Math.max(26, Math.abs(firstA[0] - x) * 0.22);
  const home = live[0] - dir * 8;
  const lane = (side: 1 | -1, height: number): Point[] => {
    const slope = dir * (Math.abs(height - y) - half);
    return [
      [x, y + side * half],
      [out, y + side * half],
      [out + slope, height],
      [home - slope, height],
      [home, y + side * half],
      [live[0], y + side * half],
    ];
  };
  const corner = dir * 34;
  const near = live[0] - dir * 17;
  const far = live[0] + dir * 17;
  const top = updates - 26;
  const low = firstUpdate[1];
  return {
    a: lane(-1, firstA[1]),
    b: lane(1, firstB[1]),
    after: [
      [near, live[1]],
      [near, top - 34],
      [near - corner, top],
      [x + corner, top],
      [x, top + 34],
      [x, low - 34],
      [x + corner, low],
      [far - corner, low],
      [far, low - 34],
      [far, live[1]],
    ],
  };
}

/** Standing with a column for each store. */
function columnWays(places: RoutePlaces): Pick<Ways, "a" | "b"> {
  const { dir, start, live, firstA, firstB, nameA } = places;
  const x = firstA[0];
  const beside = x + dir * thick;
  const far = firstB[0];
  const top = nameA - 36;
  const low = live[1] - 92;
  const corner = dir * 30;
  return {
    a: [[x, start[1]], live],
    b: [
      [beside, start[1]],
      [beside, top - 30],
      [beside + corner, top],
      [far - corner, top],
      [far, top + 30],
      [far, low - 30],
      [far - corner, low],
      [beside + corner, low],
      [beside, low + 30],
      [beside, live[1]],
    ],
  };
}

/** On a phone: one passes beside the other, and in the middle they change. */
function phoneWays(places: RoutePlaces): Pick<Ways, "a" | "b"> {
  const { dir, start, live, firstA, nameA, nameB } = places;
  const x = firstA[0];
  const beside = x - dir * thick;
  const out = x - dir * 30;
  const middle = nameB - 46;
  const top = nameA - 40;
  const end = live[1] - 60;
  return {
    a: [
      [x, start[1]],
      [x, middle],
      [out, middle + 30],
      [out, end - 19],
      [beside, end],
      [beside, live[1]],
    ],
    b: [
      [beside, start[1]],
      [beside, top],
      [out, top + 19],
      [out, middle],
      [x, middle + 30],
      live,
    ],
  };
}

function standingWays(places: RoutePlaces): Ways {
  const { dir, live, firstA, firstB, lastUpdate } = places;
  const x = firstA[0];
  const isTwoColumns = Math.abs(firstB[0] - x) > 60;
  const out = x - dir * 30;
  const low = lastUpdate[1] + 84;
  return {
    ...(isTwoColumns ? columnWays(places) : phoneWays(places)),
    after: [
      [x, live[1]],
      [x, low],
      [out, low],
      [out, live[1]],
    ],
  };
}

/** The four lines as SVG paths. */
export function routeLines(places: RoutePlaces): Record<LineName, string> {
  const isStanding = Math.abs(places.firstA[0] - places.lastA[0]) < 5;
  const { a, b, after } = isStanding ? standingWays(places) : lyingWays(places);
  const radius = isStanding ? 15 : 44;
  const aside = half * (isStanding ? 1 : places.dir);
  return {
    a: bentLine(a),
    b: bentLine(b),
    afterA: bentLine(lineBeside(after, -aside), radius, -aside),
    afterB: bentLine(lineBeside(after, aside), radius, aside),
  };
}
