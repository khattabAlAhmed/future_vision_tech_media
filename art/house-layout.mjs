// The tower house of the Social media page (spec 0023.8): where its thirty
// windows stand and how its two cameras see it. scenes/house.glsl reads it as
// defines, and the page's test holds the places in pictures.ts to it. Metres:
// x = 0 is the middle of the front, y = 0 the foot of the lowest floor in
// view, z = 0 the face of the wall, and z comes toward us.

/** @typedef {[number, number]} Pair */
/** @typedef {[number, number, number]} Vec3 */

const floor = 2.8;
const bay = 2.6;
const halfWidth = 7;
/** How deep the frame of a window lies in the wall. */
const recess = 0.32;

// One window, from the middle and the foot of its bay: its lower opening, all
// of it with the half moon, the hole in the wall, and its sill.
const room = { x: 0.405, bottom: 0.55, top: 1.53 };
const whole = { x: 0.7, bottom: 0.4, top: 2.44 };
const hole = { x: 0.46, bottom: 0.5, top: 1.58 };
const sill = 0.46;

const days = Array.from({ length: 30 }, (_, i) => i);

/** The same row of chance numbers every time (Lehmer's generator). */
const chances = (/** @type {number} */ count) => {
  let state = 7;
  return Array.from({ length: count }, () => {
    state = (state * 16807) % 2147483647;
    return state / 2147483647;
  });
};
/**
 * How far each window stands from where the builder meant it: x and y, from
 * day 1.
 */
const chance = chances(60);
const shifts = days.map(
  (i) =>
    /** @type {Pair} */ ([
      ((chance[i * 2] ?? 0) - 0.5) * 0.05,
      ((chance[i * 2 + 1] ?? 0) - 0.5) * 0.04,
    ]),
);

/**
 * How far the shutters stand open, in degrees: the left leaf, then the right.
 * @type {Readonly<Record<number, Pair>>}
 */
const open = {
  1: [152, 118],
  5: [0, 136],
  8: [160, 158],
  11: [108, 0],
  13: [146, 150],
  16: [158, 104],
  19: [0, 154],
  20: [128, 156],
  24: [156, 140],
  27: [112, 160],
};
const shutters = days.map((i) => open[i] ?? /** @type {Pair} */ ([0, 0]));

/**
 * What each camera sees of the plane of the wall (left, bottom, width and
 * height), and where it stands.
 */
export const views = {
  wide: { frame: [-22.78, -0.8, 31.98, 19.38], eye: [-8.4, 6.4, 27] },
  phone: { frame: [-7.22, 0.22, 14.44, 17.906], eye: [-2.6, 6.4, 27] },
};
/** @typedef {keyof typeof views} View */

const float = (/** @type {number} */ value) => {
  const text = String(Number(value.toFixed(5)));
  return text.includes(".") ? text : `${text}.`;
};
const floats = (/** @type {readonly number[]} */ list) =>
  list.map(float).join(",");
const pairs = (/** @type {readonly Pair[]} */ list) =>
  `vec2[${list.length}](${list.map((pair) => `vec2(${floats(pair)})`).join(",")})`;

/** The house as the scene reads it, for one camera. */
export const houseDefines = (/** @type {View} */ view) => ({
  FH: float(floor),
  CW: float(bay),
  HALF_W: float(halfWidth),
  REC: float(recess),
  FRAME: `vec4(${floats(views[view].frame)})`,
  EYE: `vec3(${floats(views[view].eye)})`,
  JITTER: pairs(shifts),
  LEAVES: pairs(shutters),
  [view.toUpperCase()]: "1",
});

/** A point of the house in the picture: from its left and its top, from 0 to 1. */
const project = (/** @type {View} */ view, /** @type {Vec3} */ [x, y, z]) => {
  const [left, bottom, width, height] = /** @type {[...Vec3, number]} */ (
    views[view].frame
  );
  const [eyeX, eyeY, eyeZ] = /** @type {Vec3} */ (views[view].eye);
  const near = eyeZ / (eyeZ - z);
  return /** @type {Pair} */ ([
    (eyeX + (x - eyeX) * near - left) / width,
    1 - (eyeY + (y - eyeY) * near - bottom) / height,
  ]);
};

/** The thirty windows in one camera's picture, as pictures.ts lists them. */
export const windowsOf = (/** @type {View} */ view) =>
  shifts.map(([right, up], i) => {
    const x = ((i % 5) - 2) * bay + right;
    const y = (5 - Math.floor(i / 5)) * floor + up;
    const corners = (
      /** @type {{ x: number, bottom: number, top: number }} */ part,
      /** @type {number} */ z,
    ) => [
      ...project(view, [x - part.x, y + part.top, z]),
      ...project(view, [x + part.x, y + part.bottom, z]),
    ];
    const box = (/** @type {number[]} */ [a = 0, b = 0, c = 0, d = 0]) => [
      a,
      b,
      c - a,
      d - b,
    ];
    // The room is seen through the hole in the wall and the frame behind it.
    const behind = corners(room, -recess);
    const before = corners(hole, 0);
    const seen = behind.map((edge, side) =>
      side < 2
        ? Math.max(edge, before[side] ?? edge)
        : Math.min(edge, before[side] ?? edge),
    );
    return {
      box: box(corners(whole, 0.03)),
      room: box(seen),
      sill: project(view, [x, y + sill, 0.1])[1],
    };
  });
