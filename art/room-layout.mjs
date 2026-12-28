// The room of the Brand identity page (spec 0023.6): where everything stands.
// scenes/room.glsl reads it as defines, and scripts/art/identity-page.mjs holds
// the places in the page's pictures.ts to it. One unit is 100 px of the wide
// picture on the back wall. x is right, y up, z toward us.

/** @typedef {[number, number, number]} Vec3 */
/** @typedef {{ u: Vec3, v: Vec3, w: Vec3 }} Frame Which way its right, its top and its front face. */
/** @typedef {Frame & { c: Vec3, h: Vec3 }} Block Its middle, and half its width, height and depth. */

const rad = Math.PI / 180;
const add = (
  /** @type {Vec3} */ [x, y, z],
  /** @type {Vec3} */ [a, b, c],
  k = 1,
) => /** @type {Vec3} */ ([x + a * k, y + b * k, z + c * k]);

/** The side wall, with the window in it. */
const sideWall = 13.7;
/** How far the light runs in x and falls in y for one unit of z. */
const sun = { a: 1.38, b: 0.58 };
/** The half moon window: its middle, its radius, how deep it sits, how thick it is. */
export const moon = { z: 3.5, y: 5.08, r: 2.95, recess: 0.2, thick: 0.2 };
const ledge = { top: 1.9, bottom: -0.6, depth: 2.3 };

/** A thing turned to the right by `turn` and leaning back by `lean`, in degrees. */
const turned = (/** @type {number} */ turn, lean = 0) => {
  const s = Math.sin(turn * rad);
  const c = Math.cos(turn * rad);
  const S = Math.sin(lean * rad);
  const C = Math.cos(lean * rad);
  return /** @type {Frame} */ ({
    u: [c, 0, -s],
    v: [-s * S, C, -c * S],
    w: [s * C, S, c * C],
  });
};

/** A leaning thing whose lowest front edge stands `up` above the ledge. */
const leaning = (
  /** @type {number} */ x,
  /** @type {number} */ z,
  /** @type {Vec3} */ h,
  /** @type {number} */ turn,
  /** @type {number} */ lean,
  /** @type {number} */ up,
) => {
  const frame = turned(turn, lean);
  const foot = add([x, ledge.top + up, z], frame.v, h[1]);
  return { ...frame, h, c: add(foot, frame.w, -h[2]) };
};

/** @type {Record<"sign" | "box" | "card" | "block" | "rest", Block>} */
export const things = {
  sign: { ...turned(0), c: [11.54, 3.8, 0.18], h: [1.78, 0.66, 0.07] },
  box: {
    ...turned(28),
    c: [6.57, ledge.top + 1.08, 0.66],
    h: [0.84, 1.08, 0.42],
  },
  card: leaning(8.47, 1.02, [0.86, 0.506, 0.02], -13, 15, 0.5),
  // The wood the card stands on, and what it leans against.
  block: {
    ...turned(-13),
    c: [8.53, ledge.top + 0.25, 0.8],
    h: [0.62, 0.25, 0.34],
  },
  rest: {
    ...turned(-13),
    c: [8.59, ledge.top + 0.78, 0.57],
    h: [0.3, 0.3, 0.1],
  },
};
const bowl = /** @type {Vec3} */ ([11.55, ledge.top, 1.25]);

/** The eye, and the piece of the back wall it frames: x, y, width, height. */
const cameras = {
  wide: { eye: /** @type {Vec3} */ ([8, 5.2, 24]), frame: [0, 0, 16, 9] },
  phone: {
    eye: /** @type {Vec3} */ ([9.6, 5.2, 24]),
    frame: [5.2, 0.1, 10.1, 10.1],
  },
};
/** @typedef {keyof typeof cameras} View */

/** Where a point of the room lies in the picture, from its left and its top, 0 to 1. */
export const project = (
  /** @type {View} */ view,
  /** @type {Vec3} */ [px, py, pz],
) => {
  const { eye, frame } = cameras[view];
  const [x = 0, y = 0, w = 1, h = 1] = frame;
  const t = eye[2] / (eye[2] - pz);
  return [
    (eye[0] + (px - eye[0]) * t - x) / w,
    1 - (eye[1] + (py - eye[1]) * t - y) / h,
  ];
};

/** The corners of a face as seen: top left, top right, bottom right, bottom left. */
export const cornersOf = (
  /** @type {View} */ view,
  /** @type {Block} */ { c, h, u, v, w },
  side = false,
) => {
  const at = (/** @type {Vec3} */ [x, y, z]) =>
    project(view, add(add(add(c, u, x), v, y), w, z));
  const [a, b, d] = h;
  return side
    ? [at([-a, b, -d]), at([-a, b, d]), at([-a, -b, d]), at([-a, -b, -d])]
    : [at([-a, b, d]), at([a, b, d]), at([a, -b, d]), at([-a, -b, d])];
};

/** The box round the glowing half moon, as seen: left, top, right, bottom. */
export const moonBox = (/** @type {View} */ view) => {
  const arch = Array.from({ length: 41 }, (_, i) => {
    const angle = (Math.PI * i) / 40;
    return project(view, [
      sideWall,
      moon.y + Math.sin(angle) * moon.r,
      moon.z - Math.cos(angle) * moon.r,
    ]);
  });
  const xs = arch.map(([x = 0]) => x);
  const ys = arch.map(([, y = 0]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** The part of the window its map covers, in radii (see room-window.mjs). */
export const windowMap = {
  width: 1536,
  height: 832,
  x: [-1.15, 1.15],
  y: [-0.12, 1.12],
};

/* The almonds: rings heaped in the bowl, every one turned its own way, and
   three that fell beside it. Each is its place in the bowl, then its direction. */
let seed = 7;
const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const heap = /** @type {const} */ ([
  { count: 9, r: 0.43, y: 0.43, tip: 0.25 },
  { count: 6, r: 0.24, y: 0.51, tip: 0.3 },
  { count: 2, r: 0.09, y: 0.59, tip: 0.2 },
]).flatMap(({ count, r, y, tip }) =>
  Array.from({ length: count }, (_, i) => {
    const a = ((i + random() * 0.5) / count) * Math.PI * 2;
    const t = a + Math.PI / 2 + (random() - 0.5) * 2.4;
    /** @type {[Vec3, Vec3]} */
    const almond = [
      [Math.cos(a) * r, y + (random() - 0.5) * 0.04, Math.sin(a) * r],
      [Math.cos(t), (random() - 0.5) * tip * 2, Math.sin(t)],
    ];
    return almond;
  }),
);
/** @type {[Vec3, Vec3][]} */
const fallen = [
  [
    [-0.98, 0.066, 0.42],
    [0.9, 0, 0.45],
  ],
  [
    [-0.78, 0.066, 0.72],
    [0.35, 0, 0.93],
  ],
  [
    [0.93, 0.066, 0.5],
    [0.7, 0, -0.7],
  ],
];

const float = (/** @type {number} */ value) => {
  const text = Number(value.toFixed(5)).toString();
  return /[.e]/.test(text) ? text : `${text}.`;
};
const vec3 = (/** @type {readonly number[]} */ values) =>
  `vec3(${values.map(float).join(",")})`;
const vec3s = (/** @type {Vec3[]} */ list) =>
  `vec3[NUTS](${list.map(vec3).join(",")})`;
const unit = (/** @type {Vec3} */ [x, y, z]) => {
  const length = Math.hypot(x, y, z);
  return /** @type {Vec3} */ ([x / length, y / length, z / length]);
};

/** Everything above as the scene reads it. */
export function roomDefines(/** @type {View} */ view) {
  const { eye, frame } = cameras[view];
  const almonds = [...heap, ...fallen];
  const { x, y } = windowMap;
  return {
    RX: float(sideWall),
    SUN_A: float(sun.a),
    SUN_B: float(sun.b),
    WZ: float(moon.z),
    WY: float(moon.y),
    WR: float(moon.r),
    REC: float(moon.recess),
    TH: float(moon.thick),
    LT: float(ledge.top),
    LB: float(ledge.bottom),
    LZ: float(ledge.depth),
    EYE: vec3(eye),
    FRAME: `vec4(${frame.map(float).join(",")})`,
    BOWL: vec3(bowl),
    ...Object.fromEntries(
      Object.entries(things).flatMap(([name, thing]) =>
        Object.entries(thing).map(([key, value]) => [
          `${name}_${key}`.toUpperCase(),
          vec3(value),
        ]),
      ),
    ),
    NUTS: String(almonds.length),
    HEAP: String(heap.length),
    NUT_AT: vec3s(almonds.map(([at]) => at)),
    NUT_TO: vec3s(almonds.map(([, to]) => unit(to))),
    MAP_X0: float(x[0] ?? 0),
    MAP_X1: float(x[1] ?? 0),
    MAP_Y0: float(y[0] ?? 0),
    MAP_Y1: float(y[1] ?? 0),
  };
}
