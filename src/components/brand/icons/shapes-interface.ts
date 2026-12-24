import { block, disc, placed, poly, type XY } from "./draw";
import type { IconShape, InterfaceIcon } from "./shapes";

const speaker = "M1.8 8.4H6L12 3V21L6 15.6H1.8Z";
/** Two slabs crossed on the diagonal, by half length and half thickness. */
const cross = (center: XY, r: number, w: number) =>
  poly(
    ...(
      [
        [-r, -w],
        [-w, -w],
        [-w, -r],
        [w, -r],
        [w, -w],
        [r, -w],
        [r, w],
        [w, w],
        [w, r],
        [-w, r],
        [-w, w],
        [-r, w],
      ] as const
    ).map(placed(center, 45)),
  );

export const interfaceShapes: Record<InterfaceIcon, IconShape> = {
  caret: {
    face: poly(
      [2.4, 5.8],
      [12, 14.2],
      [21.6, 5.8],
      [21.6, 10.8],
      [12, 19.2],
      [2.4, 10.8],
    ),
  },
  menu: {
    face:
      block(2, 3.6, 22, 6.9) +
      block(2, 10.35, 22, 13.65) +
      block(2, 17.1, 22, 20.4),
  },
  close: { face: cross([12, 12], 12, 2) },
  check: {
    face: poly(
      [1.8, 10.6],
      [8.6, 16.4],
      [22.2, 4],
      [22.2, 9.4],
      [8.6, 21.6],
      [1.8, 15.8],
    ),
  },
  warning: {
    face:
      poly(
        [10.2, 1.8],
        [13.8, 1.8],
        [22.5, 19],
        [22.5, 21.8],
        [1.5, 21.8],
        [1.5, 19],
      ) +
      poly([10.6, 7.4], [13.4, 7.4], [13, 14], [11, 14]) +
      block(10.7, 15.8, 13.3, 18.4),
  },
  sun: {
    face:
      disc(12, 12, 4.8) +
      [0, 45, 90, 135, 180, 225, 270, 315]
        .map((a) => {
          const at = placed([12, 12], a);
          return poly(
            at([6.6, -1.5]),
            at([10.4, -1.1]),
            at([10.4, 1.1]),
            at([6.6, 1.5]),
          );
        })
        .join(""),
  },
  moon: {
    face: "M13.6 2A10 10 0 1 0 22 14.4A8.4 8.4 0 0 1 13.6 2Z",
  },
  volume: {
    face:
      speaker +
      "M14.4 7.8A5.4 5.4 0 0 1 14.4 16.2L14.4 7.8Z" +
      "M16.4 2.8A11 11 0 0 1 16.4 21.2V17.8A8 8 0 0 0 16.4 6.2Z",
  },
  "volume-off": { face: speaker + cross([18, 12], 5, 1.25) },
  expand: {
    face:
      poly([2, 2], [10, 2], [2, 10]) +
      poly([22, 2], [22, 10], [14, 2]) +
      poly([22, 22], [14, 22], [22, 14]) +
      poly([2, 22], [2, 14], [10, 22]),
  },
  collapse: {
    face:
      poly([10.6, 10.6], [2.4, 10.6], [10.6, 2.4]) +
      poly([13.4, 10.6], [13.4, 2.4], [21.6, 10.6]) +
      poly([13.4, 13.4], [21.6, 13.4], [13.4, 21.6]) +
      poly([10.6, 13.4], [10.6, 21.6], [2.4, 13.4]),
  },
  captions: {
    face:
      block(1.6, 3.6, 22.4, 20.4) +
      block(4.6, 10, 10.4, 12.4) +
      block(12.6, 10, 19.4, 12.4) +
      block(4.6, 14.8, 13.4, 17.2) +
      block(15.6, 14.8, 19.4, 17.2),
  },
};
