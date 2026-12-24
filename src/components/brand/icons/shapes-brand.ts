import { block, disc, placed, poly, ringPiece } from "./draw";
import type { BrandActionIcon, DoorIcon, IconShape } from "./shapes";

const fan = [12, 15.4] as const;
const handset = placed([10.1, 13.9], 225, 1.02);
const h = (u: number, w: number) =>
  handset([u, w])
    .map((x) => x.toFixed(2))
    .join(" ");

export const brandShapes: Record<DoorIcon | BrandActionIcon, IconShape> = {
  // The Built door is a stone gate with a V cut from its top, down to the arch
  // of the doorway. One half is lit, the other is in shade, and the amber
  // keystone hangs just above the cut, about to lock the two together.
  built: {
    face: "M1.6 5.8H5.8L9.1 13.43A4.6 4.6 0 0 0 7.4 17V22.4H1.6Z",
    shade: "M22.4 5.8H18.2L14.9 13.43A4.6 4.6 0 0 1 16.6 17V22.4H22.4Z",
    accent: poly([5.5, 1.6], [18.5, 1.6], [13.9, 12.2], [10.1, 12.2]),
  },
  seen: {
    face:
      ringPiece(fan, 5.2, 10.5, 180, 216, { to: 1.3 }) +
      ringPiece(fan, 5.2, 10.5, 216, 252, { from: 1.3, to: 1.3 }) +
      ringPiece(fan, 5.2, 10.5, 252, 288, { from: 1.3, to: 1.3 }) +
      block(1.5, 16.8, 22.5, 19.4),
    shade:
      ringPiece(fan, 5.2, 10.5, 288, 324, { from: 1.3, to: 1.3 }) +
      ringPiece(fan, 5.2, 10.5, 324, 360, { from: 1.3 }),
    accent: "M8.2 15.4A3.8 3.8 0 0 1 15.8 15.4Z",
  },
  play: {
    face: poly([4.4, 1.8], [22, 12], [4.4, 12]),
    shade: poly([4.4, 12], [22, 12], [4.4, 22.2]),
  },
  pause: {
    face: block(3.4, 2, 7.9, 22) + block(13.4, 2, 17.9, 22),
    shade:
      poly([7.9, 2], [10.6, 4], [10.6, 20], [7.9, 22]) +
      poly([17.9, 2], [20.6, 4], [20.6, 20], [17.9, 22]),
  },
  quote: {
    face: block(1.8, 11.5, 10.6, 20.4) + block(13.2, 11.5, 22, 20.4),
    shade:
      poly([1.8, 11.5], [6.2, 3.6], [10.6, 3.6], [7.4, 11.5]) +
      poly([13.2, 11.5], [17.6, 3.6], [22, 3.6], [18.8, 11.5]),
  },
  arrow: {
    face: "M1.8 9.2H11.6V2.4L22.2 12H1.8Z",
    shade: "M1.8 12H22.2L11.6 21.6V14.8H1.8Z",
  },
  "arrow-out": {
    face: poly(
      [21.9, 2.1],
      [10.6, 2.1],
      [14.2, 5.7],
      [6.4, 13.5],
      [8.45, 15.55],
    ),
    shade:
      poly(
        [21.9, 2.1],
        [21.9, 13.4],
        [18.3, 9.8],
        [10.5, 17.6],
        [8.45, 15.55],
      ) + "M2 6H4.7V19.3H18V22H2Z",
  },
  email: {
    face: "M1.8 6L8.6 11.3A3.7 3.7 0 0 0 12 16.4A3.7 3.7 0 0 0 15.4 11.3L22.2 6V20.4H1.8Z",
    shade: "M3 3.7H21L14.4 8.9A4.5 4.5 0 0 0 9.6 8.9Z",
    accent: disc(12, 12.7, 2.4),
  },
  phone: {
    face: `M${h(-10.2, 2.4)}L${h(-10.2, 0.5)}C${h(-7, -6.8)} ${h(7, -6.8)} ${h(10.2, 0.5)}L${h(10.2, 2.4)}L${h(4.4, 2.4)}C${h(3, -0.6)} ${h(-3, -0.6)} ${h(-4.4, 2.4)}Z`,
    shade:
      poly(
        ...(
          [
            [-10.2, 2.4],
            [-4.4, 2.4],
            [-4.4, 6.4],
            [-10.2, 6.4],
          ] as const
        ).map(handset),
      ) +
      poly(
        ...(
          [
            [10.2, 2.4],
            [4.4, 2.4],
            [4.4, 6.4],
            [10.2, 6.4],
          ] as const
        ).map(handset),
      ),
  },
  chat: {
    face: "M1.8 2.6H17V13.8H9.6L5.2 18.2V13.8H1.8Z",
    shade: "M18.4 7H22.2V18.4H20.2V22.2L16.2 18.4H9.4L11.9 15.2H18.4Z",
  },
};
