// Lets things fall and come to rest, for the pictures of the sweets shop
// (art/README.md, The shop). Each thing is a stiff cluster of balls: the balls
// push each other apart, and after every push each cluster is brought back to
// its own shape (position based dynamics with shape matching).

import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** @typedef {[number, number, number]} Vec3 */
/** @typedef {[number, number, number, number]} Vec4 A turn (x, y, z, w), or a ball (its middle and its radius). */
/** @typedef {{ at: Vec3, turn: Vec4, size: number, born?: number }} Thing `born` is the step in which it starts to fall. */

const axes = [0, 1, 2];

/** The same row of chance numbers for the same seed (mulberry32). */
export const random = (/** @type {number} */ seed) => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/** Any turn, each as likely as the next. */
export const anyTurn = (/** @type {() => number} */ chance) => {
  const u = chance();
  const a = chance() * 6.2832;
  const b = chance() * 6.2832;
  return /** @type {Vec4} */ ([
    Math.sqrt(1 - u) * Math.sin(a),
    Math.sqrt(1 - u) * Math.cos(a),
    Math.sqrt(u) * Math.sin(b),
    Math.sqrt(u) * Math.cos(b),
  ]);
};

const joinTurns = (a, b) => [
  a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1],
  a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0],
  a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3],
  a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2],
];
const turned = ([x, y, z, w], v) => {
  const tx = 2 * (y * v[2] - z * v[1]);
  const ty = 2 * (z * v[0] - x * v[2]);
  const tz = 2 * (x * v[1] - y * v[0]);
  return [
    v[0] + w * tx + y * tz - z * ty,
    v[1] + w * ty + z * tx - x * tz,
    v[2] + w * tz + x * ty - y * tx,
  ];
};

/**
 * The turn that brings a cluster's own shape nearest to where its balls are
 * now. `spread` is that likeness: one column for each axis of the shape.
 */
function nearestTurn(turn, spread) {
  let q = turn;
  for (let round = 0; round < 5; round++) {
    const ends = [
      turned(q, [1, 0, 0]),
      turned(q, [0, 1, 0]),
      turned(q, [0, 0, 1]),
    ];
    const twist = [0, 0, 0];
    let whole = 1e-9;
    for (const l of axes) {
      const e = ends[l];
      const a = spread[l];
      twist[0] += e[1] * a[2] - e[2] * a[1];
      twist[1] += e[2] * a[0] - e[0] * a[2];
      twist[2] += e[0] * a[1] - e[1] * a[0];
      whole += e[0] * a[0] + e[1] * a[1] + e[2] * a[2];
    }
    const by = twist.map((x) => x / Math.abs(whole));
    const angle = Math.hypot(...by);
    if (angle < 1e-7) break;
    const half = Math.min(angle, 0.5) / 2;
    const s = Math.sin(half) / angle;
    q = joinTurns([by[0] * s, by[1] * s, by[2] * s, Math.cos(half)], q);
    const length = Math.hypot(...q);
    q = q.map((x) => x / length);
  }
  return q;
}

/**
 * Where everything lies at the end.
 *
 * @param {object} fall
 * @param {readonly Thing[]} fall.things
 * @param {readonly Vec4[]} fall.balls The balls of one thing of size 1.
 * @param {(x: number, y: number, z: number, radius: number) => Vec3 | null} fall.wall
 *   How far a ball must move to leave the walls and the floor.
 * @param {number} fall.steps
 * @param {number} [fall.grip] How little they slide on each other.
 * @returns {Thing[]}
 */
export function settle({ things, balls, wall, steps, grip = 0.5 }) {
  const dt = 1 / 90;
  const gravity = 9;
  const rounds = 4;
  const each = balls.length;
  const count = things.length;
  const now = new Float64Array(count * each * 3);
  const before = new Float64Array(count * each * 3);
  const middle = axes.map(
    (k) => balls.reduce((sum, ball) => sum + ball[k], 0) / each,
  );
  const shape = balls.map((ball) => axes.map((k) => ball[k] - middle[k]));
  /** The widest two balls that can touch: the size of a cell of the grid. */
  const cell =
    Math.max(...balls.map((ball) => ball[3])) *
    Math.max(...things.map((thing) => thing.size)) *
    2;
  const middles = things.map((thing) => [...thing.at]);
  const turns = things.map((thing) => [...thing.turn]);

  const place = (i, points) =>
    shape.forEach((ball, j) => {
      const v = turned(
        turns[i],
        ball.map((x) => x * things[i].size),
      );
      for (const k of axes)
        points[(i * each + j) * 3 + k] = middles[i][k] + v[k];
    });
  things.forEach((_, i) => {
    place(i, now);
    place(i, before);
  });

  const keyOf = (x, y, z) =>
    (Math.floor(x / cell) * 73856093) ^
    (Math.floor(y / cell) * 19349663) ^
    (Math.floor(z / cell) * 83492791);
  const thingOf = (ball) => Math.floor(ball / each);
  const radiusOf = (ball) => balls[ball % each][3] * things[thingOf(ball)].size;

  /** Two balls that overlap move apart, each by half, and slide less. */
  const part = (a, b) => {
    const [x, y, z] = axes.map((k) => now[a * 3 + k] - now[b * 3 + k]);
    const far = Math.hypot(x, y, z);
    const over = radiusOf(a) + radiusOf(b) - far;
    if (over <= 0 || far <= 1e-6) return;
    const push = (over * 0.5) / far;
    [x, y, z].forEach((way, k) => {
      now[a * 3 + k] += way * push;
      now[b * 3 + k] -= way * push;
    });
    for (const k of axes) {
      const [p, q] = [a * 3 + k, b * 3 + k];
      const slide = (now[p] - before[p] - (now[q] - before[q])) * 0.12 * grip;
      now[p] -= slide;
      now[q] += slide;
    }
  };

  for (let step = 0; step < steps; step++) {
    const falls = things.map((thing) => (thing.born ?? 0) <= step);
    // The last quarter is calmer, so everything is still at the end.
    const keep = step > steps * 0.75 ? 0.9 : 0.992;
    for (let a = 0; a < now.length; a++) {
      if (!falls[Math.floor(a / 3 / each)]) continue;
      const speed = Math.max(
        -0.12,
        Math.min(0.12, (now[a] - before[a]) * keep),
      );
      before[a] = now[a];
      now[a] += speed - (a % 3 === 1 ? gravity * dt * dt : 0);
    }
    for (let round = 0; round < rounds; round++) {
      const grid = new Map();
      for (let a = 0; a < count * each; a++) {
        if (!falls[thingOf(a)]) continue;
        const key = keyOf(now[a * 3], now[a * 3 + 1], now[a * 3 + 2]);
        (grid.get(key) ?? grid.set(key, []).get(key)).push(a);
      }
      for (let a = 0; a < count * each; a++) {
        if (!falls[thingOf(a)]) continue;
        for (let dx = -1; dx < 2; dx++)
          for (let dy = -1; dy < 2; dy++)
            for (let dz = -1; dz < 2; dz++) {
              const key = keyOf(
                now[a * 3] + dx * cell,
                now[a * 3 + 1] + dy * cell,
                now[a * 3 + 2] + dz * cell,
              );
              for (const b of grid.get(key) ?? [])
                if (b > a && thingOf(b) !== thingOf(a)) part(a, b);
            }
        const out = wall(
          now[a * 3],
          now[a * 3 + 1],
          now[a * 3 + 2],
          radiusOf(a),
        );
        if (!out) continue;
        for (const k of axes) {
          now[a * 3 + k] += out[k];
          now[a * 3 + k] -= (now[a * 3 + k] - before[a * 3 + k]) * 0.35 * grip;
        }
      }
      for (let i = 0; i < count; i++) {
        if (!falls[i]) continue;
        const center = [0, 0, 0];
        for (let j = 0; j < each; j++)
          for (const k of axes) center[k] += now[(i * each + j) * 3 + k] / each;
        const spread = axes.map(() => [0, 0, 0]);
        for (let j = 0; j < each; j++)
          for (const k of axes)
            for (const l of axes)
              spread[l][k] +=
                (now[(i * each + j) * 3 + k] - center[k]) * shape[j][l];
        turns[i] = nearestTurn(turns[i], spread);
        middles[i] = center;
        place(i, now);
      }
    }
  }
  return things.map(({ size }, i) => {
    const back = turned(
      turns[i],
      middle.map((x) => -x * size),
    );
    return { at: middles[i].map((x, k) => x + back[k]), turn: turns[i], size };
  });
}

/** How many texels a row has, and how many a cell of the grid. */
const WIDTH = 256;
const TEXELS = 5;

/**
 * Saves a pile as art/masters/data/<name>.f32, in the form art/data.mjs
 * describes: two texels a thing (its place and size, its turn), then a grid of
 * who is near, the highest first, so a ray asks about 20 things at most
 * (`pileOf` in scenes/shop.glsl).
 *
 * @param {string} name
 * @param {readonly Thing[]} things
 * @param {object} grid
 * @param {number} grid.x0
 * @param {number} grid.y0
 * @param {number} grid.cell
 * @param {number} grid.nx
 * @param {number} grid.ny
 * @param {number} [grid.reach] The radius of a thing of size 1.
 * @param {boolean} [grid.upright] The grid stands (x and y) and does not lie (x and z).
 */
export function savePile(
  name,
  things,
  { x0, y0, cell, nx, ny, reach = 1, upright = false },
) {
  const [across, over] = upright ? [1, 2] : [2, 1];
  const rows = Math.ceil((things.length * 2) / WIDTH);
  const height = rows + Math.ceil((nx * ny * TEXELS) / WIDTH);
  const data = new Float32Array(WIDTH * height * 4);
  things.forEach(({ at, size, turn }, i) =>
    data.set([...at, size, ...turn], i * 8),
  );
  const beyond = (at, middle) => Math.max(Math.abs(at - middle) - cell / 2, 0);
  for (let y = 0; y < ny; y++)
    for (let x = 0; x < nx; x++) {
      const [midX, midY] = [x0 + (x + 0.5) * cell, y0 + (y + 0.5) * cell];
      const near = things
        .map(({ at, size }, i) => ({
          i,
          over: at[over],
          gap:
            Math.hypot(beyond(at[0], midX), beyond(at[across], midY)) -
            size * reach,
        }))
        .filter(({ gap }) => gap < 0.12)
        .sort((a, b) => b.over - a.over);
      const from = (rows * WIDTH + (y * nx + x) * TEXELS) * 4;
      for (let k = 0; k < TEXELS * 4; k++) data[from + k] = near[k]?.i ?? -1;
    }
  const head = new Int32Array([WIDTH, height, 0, 0]);
  const file = fileURLToPath(
    new URL(`../masters/data/${name}.f32`, import.meta.url),
  );
  writeFileSync(
    file,
    Buffer.concat([Buffer.from(head.buffer), Buffer.from(data.buffer)]),
  );
  console.log(`${name}: ${things.length} things`);
}
