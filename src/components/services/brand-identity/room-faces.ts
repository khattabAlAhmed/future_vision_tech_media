import type { Identity } from "./glass";
import type { Corners, RoomView } from "./pictures";

// Where the prints lie in the room and on their sheet (spec 0023.6, AC-B3).
// Pure numbers for the engine: a print is drawn flat on a sheet, and the
// program on the graphics chip lays each part of it on its face of the room.

/** In the order they are laid, so a nearer thing covers a farther one. */
export const faceNames = ["boxSide", "boxFront", "card", "sign"] as const;
export type FaceName = (typeof faceNames)[number];

export const sheet = { width: 2048, height: 1024 } as const;

interface Place {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Each face on the sheet, with a gap between two so that none bleeds. */
export const places: Readonly<Record<FaceName, Place>> = {
  sign: { x: 0, y: 0, width: 1280, height: 480 },
  card: { x: 0, y: 496, width: 880, height: 520 },
  boxFront: { x: 1296, y: 0, width: 470, height: 600 },
  boxSide: { x: 1784, y: 0, width: 248, height: 600 },
};

/**
 * What a face's print is made of. When this is still the same, the print is
 * too: the side of the box has only the first colour and the window's shape.
 */
export const printKey = (face: FaceName, { shape, a, b, c }: Identity) =>
  (face === "boxSide" ? [shape, a] : [shape, a, b, c]).join();

/** The box stands turned by this much, so both its sides are seen narrower. */
const boxTurn = (28 * Math.PI) / 180;

type Size = Pick<RoomView, "width" | "height">;
type Spot = Corners[number];

const apart = (p: Spot, q: Spot, { width, height }: Size) =>
  Math.hypot((p[0] - q[0]) * width, (p[1] - q[1]) * height);

/** How wide a face looks, and how high, in pixels. */
export const sizeOf = (
  [topLeft, topRight, bottomRight, bottomLeft]: Corners,
  size: Size,
) => ({
  width:
    (apart(topLeft, topRight, size) + apart(bottomLeft, bottomRight, size)) / 2,
  height:
    (apart(topLeft, bottomLeft, size) + apart(topRight, bottomRight, size)) / 2,
});

/** The true shape of each face, its width over its height. */
export function ratiosOf(view: RoomView): Readonly<Record<FaceName, number>> {
  const seen = (corners: Corners) => {
    const { width, height } = sizeOf(corners, view);
    return width / height;
  };
  return {
    sign: seen(view.sign),
    // It leans back against its block, so what is seen of it is too low.
    card: 1.7,
    boxFront: seen(view.boxFront) / Math.cos(boxTurn),
    boxSide: seen(view.boxSide) / Math.sin(boxTurn),
  };
}

/** For Arabic the room is turned round. The corners stay in reading order. */
export function mirrored([a, b, c, d]: Corners): Corners {
  const flip = ([x, y]: Spot): Spot => [1 - x, y];
  return [flip(b), flip(a), flip(d), flip(c)];
}

/**
 * The matrix that takes a point of the picture to a point of the face lying
 * flat, from 0 to 1 both ways. Column by column, as WebGL wants it.
 */
export function flatten([
  [x0, y0],
  [x1, y1],
  [x2, y2],
  [x3, y3],
]: Corners): number[] {
  const dx = x0 - x1 + x2 - x3;
  const dy = y0 - y1 + y2 - y3;
  const [a1, a2, b1, b2] = [x1 - x2, x3 - x2, y1 - y2, y3 - y2];
  const whole = a1 * b2 - a2 * b1;
  const g = (dx * b2 - a2 * dy) / whole;
  const h = (a1 * dy - dx * b1) / whole;
  // From the flat face to the picture, row by row...
  const [a, b, c] = [x1 - x0 + g * x1, x3 - x0 + h * x3, x0];
  const [d, e, f] = [y1 - y0 + g * y1, y3 - y0 + h * y3, y0];
  // ...and turned round. Its scale does not matter: the program divides by it.
  return [
    e - f * h,
    f * g - d,
    d * h - e * g,
    c * h - b,
    a - c * g,
    b * g - a * h,
    b * f - c * e,
    c * d - a * f,
    a * e - b * d,
  ];
}
