import type { CountryMapData, MapCity } from "@/lib/maps";
import { projectionOf, type BoardPoint } from "@/lib/maps/project";

// The country map's geometry (spec 0021.2, AC-I10; the behaviour is spec
// 0020.3), pure, so the tests read the same slab the page draws. The country
// is one thick piece of metal, lit from the upper left: a top face, a cut
// edge on the lit side, and the side you see below and to the right, in
// three tones by the way each stretch of coast faces.

/** How far the slab's foot sits from its top, down and to the right. */
export const DEPTH: BoardPoint = [11, 32];
/** The width of its cut edges, light above and dark below. */
export const EDGE: BoardPoint = [2.5, 3];
/** Room under the slab, and beside it, for its shadow. */
const FLOOR = 54;
const ASIDE = 18;
/** The holes drilled in the slab: rows apart, holes apart, clear of the edge. */
const HOLES = { row: 14, step: 16, clear: 10 } as const;
/**
 * They grow from the coast inland, so the metal swells to the middle: each
 * size starts this far from the edge. map.css holds the widths.
 */
export const HOLE_SIZES = [0, 24, 46] as const;

/** The pins, by their outer radius. The capital's is the larger. */
export const PIN = { main: 17, city: 11 } as const;

/**
 * The rings: the capital's own, and the highlight on the pressed city, which
 * is `highlight` round the capital and `small` times that elsewhere.
 */
export const RING = { main: 24, highlight: 34, small: 0.66 } as const;

export interface PlacedCity {
  city: MapCity;
  /** The city centre, which is the pin's middle. */
  at: BoardPoint;
  /** The label's anchor point. */
  label: BoardPoint;
  /** Most of its name sits off the land, on the page itself. */
  atSea: boolean;
}

export interface MapGeometry {
  width: number;
  height: number;
  /** The coast as points on the whole unit, each ring closed and clockwise. */
  rings: BoardPoint[][];
  /** The top face as one SVG path. */
  land: string;
  /** The side below and to the right: its three tones, lightest first. */
  sides: readonly [string, string, string];
  /** The holes by size, smallest first: one line per run, dotted by its dashes. */
  holes: string[];
  /** The capital first, then the others by distance from it. */
  cities: PlacedCity[];
  /** The capital, and how far the land reaches from it. */
  origin: BoardPoint;
  reach: number;
}

const distance = (a: BoardPoint, b: BoardPoint) =>
  Math.hypot(a[0] - b[0], a[1] - b[1]);

const areaOf = (ring: readonly BoardPoint[]) =>
  ring.reduce((sum, [x, y], i) => {
    const [u, v] = ring[(i + 1) % ring.length] ?? [x, y];
    return sum + (x * v - u * y) / 2;
  }, 0);

/** On whole units (under a screen pixel), with no point twice, clockwise. */
function tidy(ring: readonly BoardPoint[]): BoardPoint[] {
  const whole = ring.map(([x, y]): BoardPoint => [
    Math.round(x),
    Math.round(y),
  ]);
  const points = whole.filter((point, i) => {
    const next = whole[(i + 1) % whole.length] ?? point;
    return next[0] !== point[0] || next[1] !== point[1];
  });
  return areaOf(points) < 0 ? points.reverse() : points;
}

/** Steps as SVG writes them shortest: `7-3 4 5`. */
const steps = (list: readonly BoardPoint[]) =>
  list
    .flat()
    .map((v, i) => (i > 0 && v >= 0 ? ` ${v}` : `${v}`))
    .join("");

const minus = (a: BoardPoint, b: BoardPoint): BoardPoint => [
  a[0] - b[0],
  a[1] - b[1],
];

/** A line through whole points, from the first, each step from the last. */
const trace = (points: readonly BoardPoint[]) => {
  const [first = [0, 0], ...rest] = points;
  return `M${steps([first])}l${steps(rest.map((p, i) => minus(p, points[i] ?? p)))}`;
};

export function insideLand(
  [x, y]: BoardPoint,
  rings: readonly BoardPoint[][],
): boolean {
  let inside = false;
  for (const ring of rings) {
    ring.forEach(([x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length] ?? [x1, y1];
      if (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1) {
        inside = !inside;
      }
    });
  }
  return inside;
}

/** How far a point is from the nearest stretch of coast. */
export function toCoast(
  [x, y]: BoardPoint,
  rings: readonly BoardPoint[][],
): number {
  let near = Infinity;
  for (const ring of rings) {
    ring.forEach(([x1, y1], i) => {
      const [x2, y2] = ring[(i + 1) % ring.length] ?? [x1, y1];
      const [dx, dy] = [x2 - x1, y2 - y1];
      const t = ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1);
      const k = Math.min(Math.max(t, 0), 1);
      near = Math.min(near, Math.hypot(x - x1 - k * dx, y - y1 - k * dy));
    });
  }
  return near;
}

/**
 * The tone of the side under one stretch of coast: 0 is the lightest, which
 * turns a little to the light, 2 the one turned full away from it. Null for
 * a stretch whose side is behind the slab.
 */
function toneOf(from: BoardPoint, to: BoardPoint): 0 | 1 | 2 | null {
  const [dx, dy] = minus(to, from);
  const length = Math.hypot(dx, dy) || 1;
  // Clockwise with y down, so the outside is on the left of the way we go.
  const [nx, ny] = [dy / length, -dx / length];
  if (nx * DEPTH[0] + ny * DEPTH[1] <= 0) return null;
  const light = (nx + ny) * -Math.SQRT1_2;
  return light > -0.45 ? 0 : light > -0.9 ? 1 : 2;
}

/** The side as strips: each a run of coast in one tone, and the same below. */
function sidesOf(rings: readonly BoardPoint[][]): [string, string, string] {
  const paths: [string, string, string] = ["", "", ""];
  const back = minus([0, 0], DEPTH);
  for (const ring of rings) {
    const tones = ring.map((point, i) =>
      toneOf(point, ring[(i + 1) % ring.length] ?? point),
    );
    // Start where the tone changes, so no run is cut in two.
    const start = tones.findIndex((tone, i) => tone !== tones.at(i - 1));
    let run: BoardPoint[] = [];
    for (let k = 0; k < ring.length; k++) {
      const i = (Math.max(start, 0) + k) % ring.length;
      const tone = tones[i] ?? null;
      const point = ring[i];
      const next = ring[(i + 1) % ring.length];
      if (tone === null || !point || !next) continue;
      run = run.length === 0 ? [point, next] : [...run, next];
      if (k < ring.length - 1 && tones[(i + 1) % ring.length] === tone) {
        continue;
      }
      const home = run
        .slice(1)
        .map((p, j) => minus(run[j] ?? p, p))
        .reverse();
      paths[tone] += `${trace(run)} ${steps([minus([0, 0], back), ...home])}z`;
      run = [];
    }
  }
  return paths;
}

/** Neighbours in one row, all of one size. */
export interface HoleRun {
  /** Its place in `HOLE_SIZES`. */
  size: number;
  holes: BoardPoint[];
}

/**
 * The holes, in rows set half a step apart. A hole is there only where it is
 * whole, clear of the coast and of every pin. Each run is one line whose
 * dashes are its holes, so hundreds of them cost a few hundred bytes.
 */
export function holesOf(
  rings: readonly BoardPoint[][],
  pins: readonly { at: BoardPoint; r: number }[],
  { width, height }: { width: number; height: number },
): HoleRun[] {
  const runs: HoleRun[] = [];
  for (let row = 0; row * HOLES.row < height; row++) {
    let last: HoleRun | undefined;
    const y = row * HOLES.row + HOLES.row / 2;
    for (let x = row % 2 ? HOLES.step / 2 : 0; x < width; x += HOLES.step) {
      const at: BoardPoint = [x, y];
      const inland = insideLand(at, rings) ? toCoast(at, rings) : 0;
      if (
        inland < HOLES.clear ||
        pins.some((pin) => distance(pin.at, at) < pin.r + 6)
      ) {
        last = undefined;
        continue;
      }
      const size = HOLE_SIZES.findLastIndex((from) => inland >= from);
      if (last?.size === size) {
        last.holes.push(at);
      } else {
        last = { size, holes: [at] };
        runs.push(last);
      }
    }
  }
  return runs;
}

export const HOLE_STEP = HOLES.step;

/** Roughly how wide a name is on the map, for where its colour comes from. */
const nameWidth = (name: string) => name.length * 9.5;

/** On the slab as you see it: its top, or the side under it. */
const onSlab = ([x, y]: BoardPoint, rings: readonly BoardPoint[][]) =>
  [0, 0.5, 1].some((t) =>
    insideLand([x - DEPTH[0] * t, y - DEPTH[1] * t], rings),
  );

export function mapGeometry(country: CountryMapData): MapGeometry {
  const { width, height, project } = projectionOf(country);
  const main = country.cities.find((city) => city.main);
  if (!main) throw new Error(`${country.code} has no main city.`);
  const place = ({ lon, lat }: MapCity): BoardPoint => {
    const [x, y] = project([lon, lat]);
    return [Math.round(x), Math.round(y)];
  };
  const origin = place(main);
  const rings = country.outline.map((ring) => tidy(ring.map(project)));
  const cities = country.cities
    .map((city) => ({ city, at: place(city) }))
    .sort((a, b) => distance(a.at, origin) - distance(b.at, origin))
    .map(({ city, at }): PlacedCity => {
      const toward = city.label === "east" ? 1 : -1;
      const gap = RING.highlight * (city.main ? 1 : RING.small) + 7;
      const x = at[0] + toward * gap;
      const samples = [0.1, 0.3, 0.5, 0.7, 0.9].map((part): BoardPoint => [
        x + toward * part * nameWidth(city.name.en),
        at[1],
      ]);
      return {
        city,
        at,
        label: [Math.round(x), at[1]],
        atSea: samples.filter((s) => onSlab(s, rings)).length < 3,
      };
    });
  const pins = cities.map(({ city, at }) => ({
    at,
    r: city.main ? RING.main : PIN.city,
  }));
  const runs = holesOf(rings, pins, { width, height });
  return {
    width: width + ASIDE,
    height: height + FLOOR,
    rings,
    land: rings.map((ring) => `${trace(ring)}z`).join(""),
    sides: sidesOf(rings),
    holes: HOLE_SIZES.map((_, size) =>
      runs
        .filter((run) => run.size === size)
        .map(({ holes: [first = [0, 0], ...rest] }) => {
          // A little past the last hole, so rounding never drops it.
          return `M${steps([first])}h${rest.length * HOLES.step + 1}`;
        })
        .join(""),
    ),
    cities,
    origin,
    reach: Math.max(...rings.flat().map((p) => distance(p, origin))),
  };
}
