// Makes the four piles of the sweets shop: `node art/piles/make.mjs`, or
// `node art/piles/make.mjs almonds` for one of them. The jar takes minutes.
// They land in art/masters/data/, and the scene of the same name reads them
// (art/README.md, The shop).

import { anyTurn, random, savePile, settle } from "./settle.mjs";

const almond = [
  [-0.62, 0, 0, 0.2],
  [-0.25, 0, -0.12, 0.27],
  [-0.25, 0, 0.12, 0.27],
  [0.22, 0, -0.17, 0.33],
  [0.22, 0, 0.17, 0.33],
  [0.62, 0, 0, 0.29],
];
const date = [
  [-0.62, 0, 0, 0.36],
  [-0.2, 0, 0, 0.44],
  [0.25, 0, 0, 0.44],
  [0.64, 0, 0, 0.35],
];
/** A diamond of pastry. */
const pastry = [
  [-0.62, 0.23, 0, 0.22],
  [0.62, 0.23, 0, 0.22],
  [0, 0.23, -0.3, 0.23],
  [0, 0.23, 0.3, 0.23],
  [-0.3, 0.23, -0.12, 0.23],
  [0.3, 0.23, 0.12, 0.23],
  [-0.3, 0.23, 0.12, 0.23],
  [0.3, 0.23, -0.12, 0.23],
];

/** Things dropped one after another over a round dish or jar. */
const dropped = (chance, { count, spread, from, every, size, vary, born }) =>
  Array.from({ length: count }, (_, i) => {
    const angle = chance() * 6.28;
    const out = spread * Math.sqrt(chance());
    return {
      at: [Math.cos(angle) * out, from + every(i), Math.sin(angle) * out],
      turn: anyTurn(chance),
      size: size * (1 - vary + 2 * vary * chance()),
      born: i * born,
    };
  });

/** A round bowl of radius `radius`, its lowest point at `foot`, open above `rim`. */
const bowl =
  ({ radius, foot = 0, rim, wide }) =>
  (x, y, z, own) => {
    const up = y - radius - foot;
    const far = Math.hypot(x, up, z);
    const over = far + own - radius;
    if (over <= 0 || y >= rim || Math.hypot(x, z) >= wide) return null;
    return [(-x / far) * over, (-up / far) * over, (-z / far) * over];
  };

/** Almonds that run out of a wooden scoop onto stone. The scoop is the one in shop-almonds.glsl. */
function almonds() {
  const chance = random(7);
  const [c, s] = [Math.cos(0.42), Math.sin(0.42)];
  const toScoop = (x, y, z) => [
    c * (x + 1.25) + s * (z + 0.55),
    y,
    -s * (x + 1.25) + c * (z + 0.55),
  ];
  const fromScoop = ([x, y, z]) => [c * x - s * z, y, s * x + c * z];
  // Half a pipe along x that lies on the stone, open at its end.
  const wall = (x, y, z, own) => {
    const out = [0, y < own ? own - y : 0, 0];
    const push = (way) => fromScoop(way).forEach((v, k) => (out[k] += v));
    const [a, b, e] = toScoop(x, y, z);
    if (a < 0.78 && b < 1.25) {
      const axis = Math.max(-1.55, Math.min(1.2, a));
      const far = Math.hypot(a - axis, b - 0.98, e);
      const away = [(a - axis) / far, (b - 0.98) / far, e / far];
      const over = far + own - 0.86;
      if (over > 0 && far < 0.95) push(away.map((v) => -v * over));
      else if (far >= 0.95 && far < 0.95 + own)
        push(away.map((v) => v * (0.95 + own - far)));
    }
    return out.some(Boolean) ? out : null;
  };
  const inScoop = 84;
  const things = Array.from({ length: 132 }, (_, i) => {
    const inside = i < inScoop;
    const along = inside
      ? -1.0 + 1.9 * chance()
      : 1.1 + 1.5 * chance() * chance();
    const [x, , z] = fromScoop([
      along,
      0,
      (chance() - 0.5) * (inside ? 0.8 : 2.0),
    ]);
    return {
      at: [x - 1.25, 1.1 + (0.42 * (i % inScoop)) / 5, z - 0.55],
      turn: anyTurn(chance),
      size: 0.34 * (0.88 + 0.24 * chance()),
      born: (i % inScoop) * 7,
    };
  });
  const rolledAway = [
    [1.9, 1.1],
    [2.2, -0.5],
    [0.4, 1.75],
    [2.75, 0.6],
    [-1.0, 1.75],
    [1.5, -1.6],
    [2.5, 1.9],
    [-2.2, 1.2],
  ].map(([x, z]) => ({
    at: [x, 0.4, z],
    turn: [0, Math.sin(x * 3), 0, Math.cos(x * 3)],
    size: 0.34 * (0.9 + 0.2 * chance()),
    born: 0,
  }));
  const still = settle({
    things: [...things, ...rolledAway],
    balls: almond,
    wall,
    steps: 1100,
  }).filter(
    ({ at: [x, y, z] }) => y > -0.1 && Math.abs(x) < 3.9 && Math.abs(z) < 3.4,
  );
  savePile("almonds", still, { x0: -4, y0: -3.5, cell: 0.32, nx: 25, ny: 22 });
}

/** Almonds in the pan of the balance. */
function pan() {
  const things = dropped(random(3), {
    count: 120,
    spread: 0.5,
    from: 0.7,
    every: (i) => i * 0.05,
    size: 0.2,
    vary: 0.1,
    born: 14,
  });
  const still = settle({
    things,
    balls: almond,
    wall: bowl({ radius: 1.42, rim: 1.2, wide: 1.05 }),
    steps: 3000,
    grip: 0.9,
  }).filter(
    ({ at: [x, y, z] }) => y > -0.2 && y < 0.8 && Math.hypot(x, z) < 1.1,
  );
  savePile("pan", still, { x0: -1.2, y0: -1.2, cell: 0.2, nx: 12, ny: 12 });
}

/** Diamonds of pastry in a tall glass jar. */
function jar() {
  const [floor, radius] = [0.12, 0.8];
  const wall = (x, y, z, own) => {
    const out = [0, y < floor + own ? floor + own - y : 0, 0];
    const far = Math.hypot(x, z);
    const over = far + own - radius;
    if (over > 0) {
      out[0] = (-x / far) * over;
      out[2] = (-z / far) * over;
    }
    return out.some(Boolean) ? out : null;
  };
  const things = dropped(random(11), {
    count: 150,
    spread: 0.35,
    from: 1.2,
    every: (i) => (i % 75) * 0.1,
    size: 0.37,
    vary: 0.05,
    born: 16,
  });
  const still = settle({
    things,
    balls: pastry,
    wall,
    steps: 2200,
    grip: 0.7,
  }).filter(({ at: [, y] }) => y < 2.35);
  savePile("jar", still, {
    x0: -0.9,
    y0: 0,
    cell: 0.18,
    nx: 10,
    ny: 15,
    reach: 1.05,
    upright: true,
  });
}

/** Dates in a bowl beside the coffee. */
function dates() {
  const things = dropped(random(5), {
    count: 30,
    spread: 0.4,
    from: 0.8,
    every: (i) => i * 0.1,
    size: 0.27,
    vary: 0.1,
    born: 14,
  });
  const still = settle({
    things,
    balls: date,
    wall: bowl({ radius: 1.05, foot: 0.06, rim: 0.9, wide: 0.95 }),
    steps: 1100,
    grip: 0.9,
  }).filter(({ at: [x, y, z] }) => y > -0.1 && Math.hypot(x, z) < 1.1);
  savePile("dates", still, { x0: -1.2, y0: -1.2, cell: 0.24, nx: 10, ny: 10 });
}

const piles = { almonds, pan, jar, dates };
const word = process.argv[2];
const chosen = word ? [piles[word]] : Object.values(piles);
if (!chosen[0]) {
  console.error(
    `No pile called ${word}. There is ${Object.keys(piles).join(", ")}`,
  );
  process.exit(1);
}
for (const make of chosen) make();
