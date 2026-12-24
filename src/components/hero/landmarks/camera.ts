// Where the viewer stands (spec 0022). The live picture is the still picture
// moved: it is fitted to its box exactly as CSS fits the `<img>` (cover, at
// the same anchor), so the hand over from one to the other cannot jump.

import {
  inverse,
  lerp,
  lookAt,
  mixVec,
  multiply,
  onScreen,
  perspective,
  transform,
  type Mat4,
  type Vec2,
  type Vec3,
} from "./math";
import { anchorFor, pictureSize, type Shape } from "./pictures";
import { groupAt, stride, vPlace } from "./world";

export interface View {
  shape: Shape;
  /** Where the V sits across the screen, from -1 to 1 (`shiftFor`). */
  shift: number;
  /** The canvas, in any unit. */
  width: number;
  height: number;
  /** How far down the canvas the picture's own box reaches, in that unit. */
  frame: number;
}

/** How the viewer has moved. All zero is the still picture. */
export interface Pose {
  /** The turn round the world, in radians. */
  orbit: number;
  /** The small drift with the pointer, -1 to 1. */
  drift: Vec2;
  /** The way into the eye, 0 to 1. */
  dive: number;
}

export const restPose: Pose = { orbit: 0, drift: [0, 0], dive: 0 };

/** The most a drag turns the view (AC-5). */
export const maxOrbit = 0.5;

export interface Camera {
  eye: Vec3;
  viewProjection: Mat4;
  inverse: Mat4;
}

const lens = {
  wide: { angle: 33, distance: 15.6 },
  phone: { angle: 40, distance: 17.5 },
} as const;

/** The eye inside the V: where the dive ends. */
const eyeAt: Vec3 = [
  vPlace.x - 0.14 * vPlace.scale,
  vPlace.y + 0.13 * vPlace.scale,
  vPlace.z,
];

/** How a part of the whole picture lands on the canvas: a scale and a move. */
function fit(view: View, dive: number): { scale: Vec2; move: Vec2 } {
  const { width, height, shape, shift } = view;
  // On the way in, the world fills the whole canvas.
  const frame = lerp(view.frame, height, dive);
  const picture = pictureSize[shape];
  const aspect = picture.width / picture.height;
  const [ax, ay] = anchorFor(shape, shift);
  const across = Math.max(width, frame * aspect);
  const down = across / aspect;
  // On the way in, the eye comes to the middle of the screen.
  const left = (width - across) * lerp(ax, 0.5, dive);
  const top = (frame - down) * lerp(ay, 0.5, dive);
  const scale: Vec2 = [across / width, down / height];
  return {
    scale,
    move: [
      (2 * left) / width - 1 + scale[0],
      1 - (2 * top) / height - scale[1],
    ],
  };
}

export function cameraFor(view: View, pose: Pose): Camera {
  const { orbit, drift, dive } = pose;
  const wide = view.shape === "wide";
  const { angle, distance } = lens[view.shape];
  const turn = orbit + drift[0] * 0.055;
  const eye = mixVec(
    [
      Math.sin(turn) * distance,
      4.55 + drift[1] * 0.45,
      -3 + Math.cos(turn) * distance,
    ],
    [eyeAt[0], eyeAt[1], eyeAt[2] + 0.6],
    dive,
  );
  const target = mixVec([0, 2.35, -3], eyeAt, Math.min(1, dive * 1.6));

  const picture = pictureSize[view.shape];
  const projection = perspective(
    1 / Math.tan((angle * Math.PI) / 360),
    picture.width / picture.height,
    0.1,
    90,
    wide ? [view.shift * (1 - dive), 0.02 * (1 - dive)] : [0, 0],
  );
  const { scale, move } = fit(view, dive);
  const viewProjection = multiply(
    onScreen(scale, move),
    multiply(projection, lookAt(eye, target)),
  );
  return { eye, viewProjection, inverse: inverse(viewProjection) };
}

/** A point of the world on the canvas, 0 to 1 from its top left. */
export function project(camera: Camera, point: Vec3): Vec2 {
  const [x, y] = transform(camera.viewProjection, point);
  return [x * 0.5 + 0.5, 0.5 - y * 0.5];
}

/** Every angle the ground can be seen from, for `seenBoxes`. */
const poses: readonly Pose[] = [
  ...[-1, -0.66, -0.33, 0, 0.33, 0.66, 1].flatMap((turn) =>
    [-1, 1].map((nod) => ({
      orbit: turn * maxOrbit,
      drift: [Math.sign(turn), nod] as const,
      dive: 0,
    })),
  ),
  ...[0.25, 0.5, 0.75, 0.9].map((dive) => ({ ...restPose, dive })),
];

/**
 * The boxes worth drawing: every place, and the ground that some angle can
 * show (or that throws a shadow close by). About a third of the ground never
 * comes into any view.
 */
export function seenBoxes(
  boxes: Float32Array,
  shape: Shape,
  shift: number,
): Float32Array {
  const { width, height } = pictureSize[shape];
  const cameras = poses.map(
    (pose) =>
      cameraFor(
        {
          shape,
          shift,
          width,
          // On the way in, the squarest screen of its shape sees the most.
          height: pose.dive ? width / 1.15 : height,
          frame: height,
        },
        pose,
      ).viewProjection,
  );
  const isSeen = (x: number, top: number, z: number) =>
    cameras.some((m) =>
      // The top as it is, and as high as a wave can lift it.
      [top, top + 0.9].some((y) => {
        const w = m[3] * x + m[7] * y + m[11] * z + m[15];
        // A tile is half a unit wide, so its middle may be a little outside.
        const reach = w + 1.6;
        return (
          w > -0.5 &&
          Math.abs(m[0] * x + m[4] * y + m[8] * z + m[12]) < reach &&
          Math.abs(m[1] * x + m[5] * y + m[9] * z + m[13]) < reach + 1
        );
      }),
    );
  const kept: number[] = [];
  for (let at = 0; at < boxes.length; at += stride) {
    const [x = 0, y = 0, z = 0, , half = 0] = boxes.subarray(at, at + 5);
    if (boxes[at + groupAt] || isSeen(x, y + half, z)) kept.push(at);
  }
  const out = new Float32Array(kept.length * stride);
  kept.forEach((from, to) =>
    out.set(boxes.subarray(from, from + stride), to * stride),
  );
  return out;
}
