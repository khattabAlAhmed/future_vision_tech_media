// The reading lamp as geometry (spec 0023.4, AC-A5): a base, two arms and a
// head, joined at every moment. A point for the head gives the two angles,
// heavy springs carry the lamp there, and it rests where neither its head nor
// its arms lie over a word. Pure. lamp-engine.ts measures and draws it.
// Angles are in radians and places in pixels of the stage, from its left.

export interface Spot {
  x: number;
  y: number;
}

/** A row of words on the stage. */
export interface WordBox {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/** Which way the elbow folds. */
export type Bend = 1 | -1;

/** The lamp's size on this screen. */
export interface Rig {
  base: Spot;
  /** From joint to joint. */
  arm: number;
  forearm: number;
  /** From the last joint to the middle of the lamp's window. */
  head: number;
  bend: Bend;
  /** How far from the window the middle of the light may lie. */
  throwLength: number;
}

/** The three angles, and from the window to the middle of the light. */
export type Pose = readonly [
  arm: number,
  forearm: number,
  head: number,
  lightX: number,
  lightY: number,
];

const clamp = (value: number, least: number, most: number) =>
  Math.min(Math.max(value, least), most);

const along = ({ x, y }: Spot, angle: number, length: number): Spot => ({
  x: x + Math.cos(angle) * length,
  y: y + Math.sin(angle) * length,
});

const turn = Math.PI * 2;

/** The same angle, reached the short way from another. */
export const shortWay = (angle: number, from: number): number =>
  from + ((((angle - from) % turn) + turn * 1.5) % turn) - turn / 2;

/** How the lamp stands with its window at `eye`, looking at `at`. */
export interface Stance {
  eye: Spot;
  at: Spot;
  /** Turned this much away from what it lights. */
  tilt?: number;
  bend?: Bend;
}

/** Two bone inverse kinematics: the angles that put the window at `eye`. */
export function poseFor(
  rig: Rig,
  { eye, at, tilt = 0, bend = rig.bend }: Stance,
): Pose {
  const { base, arm, forearm, head, throwLength } = rig;
  const look = Math.atan2(at.y - eye.y, at.x - eye.x) + tilt;
  const neck = along(eye, look, -head);
  const way = Math.atan2(neck.y - base.y, neck.x - base.x);
  // Never quite straight and never folded flat, however far the point is.
  const reach = clamp(
    Math.hypot(neck.x - base.x, neck.y - base.y),
    Math.abs(arm - forearm) + 14,
    (arm + forearm) * 0.992,
  );
  const fold = (reach ** 2 + arm ** 2 - forearm ** 2) / (2 * reach * arm);
  const first = way + bend * Math.acos(clamp(fold, -1, 1));
  const elbow = along(base, first, arm);
  const end = along(base, way, reach);
  const light = along(end, look, head);
  const [dx, dy] = [at.x - light.x, at.y - light.y];
  const share = Math.min(1, throwLength / (Math.hypot(dx, dy) || 1));
  return [
    first,
    Math.atan2(end.y - elbow.y, end.x - elbow.x),
    look,
    dx * share,
    dy * share,
  ];
}

/** Where the joints are, one after the other, from the angles. */
export function jointsOf(
  { base, arm, forearm, head }: Rig,
  pose: Pose,
): { elbow: Spot; neck: Spot; eye: Spot } {
  const elbow = along(base, pose[0], arm);
  const neck = along(elbow, pose[1], forearm);
  return { elbow, neck, eye: along(neck, pose[2], head) };
}

/** The same pose with every angle the short way from another pose. */
export const nearest = (pose: Pose, from: Pose): Pose => [
  shortWay(pose[0], from[0]),
  shortWay(pose[1], from[1]),
  shortWay(pose[2], from[2]),
  pose[3],
  pose[4],
];

/* ---------------------------------------------------------- the springs */

export interface Motion {
  pose: Pose;
  speed: Pose;
}

export const standing = (pose: Pose): Motion => ({
  pose,
  speed: [0, 0, 0, 0, 0],
});

/** Stiffness and brake: past the point by a hair, and then still. */
const springs = [
  [74, 13.4],
  [74, 13.4],
  [82, 14.6],
  [70, 14],
  [70, 14],
] as const;
/** A hand holds it harder. */
const grip = 2.6;
/** The longest step that stays steady, in seconds. */
const longest = 0.004;

/** The lamp after some seconds on its way to `goal`. */
export function swing(
  motion: Motion,
  goal: Pose,
  seconds: number,
  isHeld = false,
): Motion {
  const hold = isHeld ? grip : 1;
  const place = [...motion.pose];
  const speed = [...motion.speed];
  for (let left = seconds; left > 0; left -= longest) {
    const step = Math.min(left, longest);
    springs.forEach(([stiffness, brake], i) => {
      const [at, fast, to] = [place[i] ?? 0, speed[i] ?? 0, goal[i] ?? 0];
      const next =
        fast +
        (stiffness * hold * (to - at) - brake * Math.sqrt(hold) * fast) * step;
      speed[i] = next;
      place[i] = at + next * step;
    });
  }
  return { pose: asPose(place), speed: asPose(speed) };
}

const asPose = ([a = 0, b = 0, c = 0, x = 0, y = 0]: number[]): Pose => [
  a,
  b,
  c,
  x,
  y,
];

/** So near its goal and so slow that nobody sees it move. */
export const isAtRest = ({ pose, speed }: Motion, goal: Pose): boolean =>
  pose.every((value, i) => {
    const isAngle = i < 3;
    return (
      Math.abs(speed[i] ?? 0) < (isAngle ? 0.0012 : 0.5) &&
      Math.abs(value - (goal[i] ?? 0)) < (isAngle ? 0.0006 : 0.3)
    );
  });

/* ---------------------------------------------------- the resting place */

/** Where the lamp would like to stand to light one place. */
export interface Wish {
  /** The best place for its window, and others that would do. */
  eyes: readonly Spot[];
  at: Spot;
  /** Up and down it may move only half as far. */
  isTight?: boolean;
}

export interface Room {
  words: readonly WordBox[];
  /** Half as thick as the head and the two arms, with a hair of air. */
  head: number;
  arm: number;
  forearm: number;
  width: number;
  /** Whether the elbow should stay in the picture. */
  isElbowIn: boolean;
}

/** How far it may move from its wish, and how finely it tries. */
const search = { far: 72, step: 6 };
/** How much each kind of fault counts, beside a pixel of distance. */
const faults = { head: 30, arm: 125, tilt: 16, other: 14, bend: 30, short: 12 };

const gapTo = ({ left, top, right, bottom }: WordBox, { x, y }: Spot) =>
  Math.hypot(
    Math.max(left - x, 0, x - right),
    Math.max(top - y, 0, y - bottom),
  );

/** How much of an arm lies over words, counted every nine pixels. */
function hides(a: Spot, b: Spot, half: number, room: Room): number {
  const [left, right] = [Math.min(a.x, b.x) - half, Math.max(a.x, b.x) + half];
  const [top, bottom] = [Math.min(a.y, b.y) - half, Math.max(a.y, b.y) + half];
  const near = room.words.filter(
    (word) =>
      word.left < right &&
      word.right > left &&
      word.top < bottom &&
      word.bottom > top,
  );
  if (near.length === 0) return 0;
  const count = Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 9);
  let sum = 0;
  for (let i = 0; i <= count; i++) {
    const spot = {
      x: a.x + ((b.x - a.x) * i) / count,
      y: a.y + ((b.y - a.y) * i) / count,
    };
    if (spot.x < -20 || spot.x > room.width + 20 || spot.y < -20) continue;
    const gap = Math.min(...near.map((word) => gapTo(word, spot)));
    if (gap < half) sum += gap < half - 2 ? 1 : 0.1;
  }
  return sum;
}

/** Every place it may try, the nearest to its wish first. */
function placesNear({ eyes, isTight }: Wish): (Spot & { cost: number })[] {
  const { far, step } = search;
  const count = (far / step) * 2 + 1;
  const moves = Array.from({ length: count }, (_, i) => i * step - far);
  return eyes
    .flatMap((eye, i) =>
      moves.flatMap((dx) =>
        moves.map((dy) => ({
          x: eye.x + dx,
          y: eye.y + dy,
          far: Math.hypot(dx, dy * (isTight ? 2 : 1)),
          first: i * faults.other,
        })),
      ),
    )
    .filter((place) => place.far <= far)
    .map(({ x, y, far: distance, first }) => ({ x, y, cost: distance + first }))
    .sort((a, b) => a.cost - b.cost);
}

/** Straight at what it lights, then a little to one side and the other. */
const tilts = Array.from(
  { length: 13 },
  (_, i) => (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.35,
);

/**
 * The stance nearest to a wish from which neither the head nor the arms hide
 * a word. Words count for more than an elbow outside the picture.
 */
export function restingPlace(
  rig: Rig,
  wish: Wish,
  room: Room,
): Required<Stance> {
  const { at, eyes } = wish;
  const [first = at] = eyes;
  let best: Required<Stance> = { eye: first, at, tilt: 0, bend: rig.bend };
  let least = Infinity;
  for (const { x, y, cost } of placesNear(wish)) {
    if (cost >= least) break;
    const eye = { x, y };
    const covered = room.words.reduce(
      (sum, word) => sum + Math.max(0, room.head - gapTo(word, eye)),
      0,
    );
    const start = cost + covered * faults.head;
    if (start >= least) continue;
    for (const bend of [rig.bend, rig.bend === 1 ? -1 : 1] as const) {
      for (const tilt of tilts) {
        let sum =
          start +
          Math.abs(tilt) * faults.tilt +
          (bend === rig.bend ? 0 : faults.bend);
        if (sum >= least) continue;
        const stance = { eye, at, tilt, bend };
        const pose = poseFor(rig, stance);
        const elbow = along(rig.base, pose[0], rig.arm);
        const neck = along(eye, pose[2], -rig.head);
        const reached = Math.hypot(neck.x - elbow.x, neck.y - elbow.y);
        const out = Math.max(0, 14 - elbow.x, elbow.x - room.width + 14);
        sum += Math.abs(reached - rig.forearm) * faults.short;
        if (room.isElbowIn) sum += Math.min(120, out * 1.5);
        if (sum >= least) continue;
        sum += hides(rig.base, elbow, room.arm, room) * faults.arm;
        if (sum < least)
          sum += hides(elbow, neck, room.forearm, room) * faults.arm;
        if (sum >= least) continue;
        least = sum;
        best = stance;
      }
    }
  }
  return best;
}
