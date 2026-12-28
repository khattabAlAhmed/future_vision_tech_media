// The strip of film in the gate, one frame of it (spec 0023.7). It is flat, so
// it is worked out pixel by pixel and needs no scene. It repeats downward.
// Sizes are in units of scenes/film-gate.glsl: one unit is 100 px of the film.

import { shrink } from "./in-light.mjs";

const FILM = 2.9;
const PITCH = (FILM * 326) / 600;
const FRAME = { width: 0.9, height: 0.63 };
const HOLE = { x: 1.1675, width: 0.116, height: 0.082 };
/** Where the light on the cut edges comes from. */
const FROM = { x: -0.55, y: 0.62 };
/** Drawn this many times larger, then made smaller. */
const FINER = 3;

const mod = (a, n) => ((a % n) + n) % n;
const mix = (a, b, t) => a + (b - a) * t;
const step = (from, to, x) => {
  const t = Math.min(1, Math.max(0, (x - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
/** A soft line or spot: 1 at its middle, falling away over `width`. */
const soft = (x, width) => Math.exp(-((x / width) ** 2));
const hash = (x, y) => {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return n - Math.floor(n);
};

/** Noise that repeats every `n` cells downward, so the tile has no seam. */
function noise(x, y, n) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [a, b] = [x - i, y - j];
  const across = a * a * (3 - 2 * a);
  const down = b * b * (3 - 2 * b);
  const at = (p, q) => hash(p, mod(q, n));
  return mix(
    mix(at(i, j), at(i + 1, j), across),
    mix(at(i, j + 1), at(i + 1, j + 1), across),
    down,
  );
}
const cloud = (x, y, n) =>
  noise(x * n, y * n, n) * 0.55 +
  noise(x * n * 2 + 9, y * n * 2, n * 2) * 0.3 +
  noise(x * n * 4 + 5, y * n * 4, n * 4) * 0.15;

/** How far a point is from a box with round corners, negative inside. */
function box(x, y, width, height, round) {
  const p = Math.abs(x) - width + round;
  const q = Math.abs(y) - height + round;
  const outside = Math.hypot(Math.max(p, 0), Math.max(q, 0));
  return outside + Math.min(Math.max(p, q), 0) - round;
}
const toHole = (x, y) =>
  box(
    Math.abs(x) - HOLE.x,
    mod(y, PITCH / 4) - PITCH / 8,
    HOLE.width,
    HOLE.height,
    0.035,
  );

const specks = Array.from({ length: 26 }, (_, i) => ({
  x: (hash(i, 3) * 2 - 1) * FRAME.width * 0.94,
  y: (hash(i, 7) * 2 - 1) * FRAME.height * 0.92,
  size: 0.003 + 0.007 * hash(i, 11) ** 3,
  dark: 0.3 + 0.6 * hash(i, 13),
}));

/** The film's own surface, a little bowed: the lamp lies on it as two long lines. */
function surface(x, v) {
  const bow = x / 1.45;
  const silk = cloud(x * 0.35 + 3, v, 6) - 0.5;
  const shine =
    0.05 * soft(bow + 0.56 + silk * 0.1, 0.13) +
    0.02 * soft(bow - 0.8, 0.1) +
    0.01 * (1 - bow * 0.6);
  const gloss = shine * (0.86 + 0.28 * noise(x * 90, v * 8, 8));
  return [0.005 + gloss * 0.62, 0.0046 + gloss * 0.6, 0.0044 + gloss * 0.56];
}

/** The cut edges catch the light: thin lines on the side away from it. */
function cutEdges(x, y, hole, edge) {
  const e = 0.0015;
  const slope =
    ((toHole(x + e, y) - hole) / e) * FROM.x +
    ((toHole(x, y + e) - hole) / e) * FROM.y;
  const rim = soft(hole - 0.01, 0.01);
  const side = soft(edge - 0.012, 0.012);
  const sideColor = x < 0 ? [0.22, 0.2, 0.16] : [0.07, 0.06, 0.05];
  const lit = [0.34, 0.3, 0.24];
  const dim = [0.03, 0.028, 0.024];
  return sideColor.map(
    (color, c) =>
      rim * (Math.max(0, -slope) * lit[c] + Math.max(0, slope) * dim[c]) +
      side * color,
  );
}

/** Marks the maker left between the holes and the edge: two dashes, a triangle. */
function makersMark(x, y) {
  const m = mod(y + PITCH / 2, PITCH);
  const across = Math.abs(Math.abs(x) - 1.375);
  const dash = (at, half) =>
    step(
      0.012,
      0.004,
      Math.max(across - 0.01, Math.abs(m - PITCH * at) - half),
    );
  if (x > 0) return Math.min(1, dash(0.3, 0.085) + dash(0.46, 0.03));
  const along = m - PITCH * 0.7;
  return step(
    0.012,
    0.004,
    Math.max(across - along * 0.45, Math.abs(along - 0.035) - 0.035),
  );
}

/** The clear frame, lit from behind, with its scratches, a hair and dust. */
function openFrame(x, y, v, inside) {
  const far = Math.hypot((x + 0.1) / FRAME.width, (y - 0.06) / FRAME.height);
  const uneven = cloud(x * 0.8 + 11, v, 3) - 0.5;
  const fine = noise(x * 160, v * 260, 260) - 0.5;
  const streak = noise(x * 60, 0, 1) - 0.5;
  const light =
    (1.1 - 0.3 * far * far) *
    (1 + 0.2 * uneven + 0.05 * fine + 0.035 * streak) *
    (1 - 0.34 * Math.exp(inside / 0.035));
  const middle = Math.min(
    1,
    Math.max(0, 0.22 + 0.6 * far * far - 0.6 * uneven),
  );
  const warm = Math.min(1, middle + 0.7 * Math.exp(inside / 0.05));

  const wave = 0.004 * Math.sin(v * 6.283);
  const scratches =
    0.55 * soft(x - 0.47 - wave, 0.0028) -
    0.38 * soft(x + 0.63, 0.0035) * step(0.35, 0.6, noise(3, v * 7, 7));
  const turn = Math.atan2(y + 1.02, x + 0.52);
  const hair =
    soft(Math.hypot(x + 0.52, y + 1.02) - 0.6, 0.004) *
    step(0.5, 0.56, turn) *
    step(1.34, 1.25, turn);
  const dust = specks.reduce((most, speck) => {
    const away = Math.hypot(x - speck.x, y - speck.y);
    if (away >= speck.size * 3) return most;
    const dark = speck.dark * step(speck.size * 1.5, speck.size * 0.6, away);
    return Math.max(most, dark);
  }, 0.55 * hair);

  return [mix(1, 0.95, warm), mix(0.68, 0.36, warm), mix(0.25, 0.05, warm)].map(
    (color) =>
      Math.min(1, color * light * (1 + scratches * 0.5)) * (1 - 0.62 * dust),
  );
}

/** Red, green and blue as light, then how solid the film is here. */
function colorAt(x, y, v, pixel) {
  const hole = toHole(x, y);
  const edge = FILM / 2 - Math.abs(x);
  const solid = Math.min(step(-pixel, pixel, hole), step(0, 2 * pixel, edge));
  if (solid <= 0) return [0, 0, 0, 0];

  const edges = cutEdges(x, y, hole, edge);
  const mark = 0.75 * makersMark(x, y);
  // The frame's edge is not quite straight, and light creeps into the black.
  const wobble =
    0.005 * (noise(x * 9 + 40, v * 6, 6) - 0.5) +
    0.004 * (noise(x * 50, v * 31, 31) - 0.5);
  const frame = box(x, y, FRAME.width, FRAME.height, 0.075) + wobble;
  const out = Math.max(frame, 0);
  const creep =
    (0.15 * Math.exp(-out / 0.012) + 0.018 * Math.exp(-out / 0.09)) *
    step(-0.02, 0, hole);
  const film = surface(x, v).map(
    (color, c) =>
      mix(color + edges[c], [0.62, 0.27, 0.05][c], mark) +
      creep * [1, 0.24, 0.03][c],
  );
  const open = step(0.006, -0.006, frame);
  if (open <= 0) return [...film, solid];
  const lit = openFrame(x, y, v, frame);
  return [...film.map((color, c) => mix(color, lit[c], open)), solid];
}

/** One frame of the strip, `width` by `height` pixels. */
export function filmStrip(width, height) {
  const [w, h] = [width * FINER, height * FINER];
  const pixel = FILM / w;
  const tile = new Float32Array(w * h * 4);
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      const x = (i + 0.5) * pixel - FILM / 2;
      const y = PITCH / 2 - (j + 0.5) * pixel;
      tile.set(colorAt(x, y, (j + 0.5) / h, pixel), (j * w + i) * 4);
    }
  // Three frames, and the middle one is kept: its edges know their neighbours.
  const three = new Float32Array(tile.length * 3);
  for (let i = 0; i < 3; i++) three.set(tile, i * tile.length);
  const { pixels } = shrink(
    { pixels: three, width: w, height: h * 3 },
    width,
    height * 3,
  );
  const size = width * height * 4;
  return { pixels: pixels.slice(size, size * 2), width, height };
}
