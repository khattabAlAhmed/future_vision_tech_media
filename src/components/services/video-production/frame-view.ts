import type { Box } from "../shared/pictures.ts";

// Which part of the drawn 16 to 9 picture a frame shows. Pure.

/** Its left and top corner, then its width and height, as shares. */
export type View = readonly [number, number, number, number];

export const wide = 16 / 9;

/** The whole drawn picture. */
export const wholeView: View = [0, 0, 1, 1];

/** The middle of a view, cut to a shape, as `object-fit: cover` does. */
export function coverView(shape: number, view: View = wholeView): View {
  const [left, top, width, height] = view;
  const own = (width / height) * wide;
  const kept = own > shape ? [shape / own, 1] : [1, own / shape];
  const [across = 1, down = 1] = kept;
  return [
    left + (width * (1 - across)) / 2,
    top + (height * (1 - down)) / 2,
    width * across,
    height * down,
  ];
}

/** Close to the glass, for the small pictures of the four looks. */
export function closeView(
  [left, top, right, bottom]: Box,
  width: number,
  shape: number,
): View {
  const height = (width * wide) / shape;
  return [
    (left + right) / 2 - width / 2,
    Math.min(1 - height, (top + bottom) / 2 - height * 0.56),
    width,
    height,
  ];
}
