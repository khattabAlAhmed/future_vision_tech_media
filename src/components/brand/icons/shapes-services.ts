import { vCorners, vEye } from "@/components/hero/v3d/geometry";
import type { ServiceGlyph } from "@/lib/brand/glyph-names";

import {
  band,
  block,
  cut,
  disc,
  endAtLine,
  placed,
  polar,
  poly,
  ringPiece,
  type XY,
} from "./draw";
import { logoV, pupil } from "./draw-logo";
import type { IconShape } from "./shapes";

const n = (p: XY) => `${p[0].toFixed(2)} ${p[1].toFixed(2)}`;

// The logo's V under a round window that is being put together. The window
// sits where the logo has the ring of its eye, in pieces of real thickness.
const markV = logoV([12, 13], 10.3);
const eyeAt = markV.at([vEye.ring.cx, vEye.ring.cy + 0.06]);
const [IN, OUT] = [5.3, 7.5];
const valley = markV.at(vCorners.valley);
const ringLeft = endAtLine(
  eyeAt,
  IN,
  OUT,
  valley,
  markV.at(vCorners.leftTip),
  1.3,
);
const ringRight = endAtLine(
  eyeAt,
  IN,
  OUT,
  valley,
  markV.at(vCorners.rightTip),
  1.3,
);

/** A round topped window standing on `foot`, by its half width and height. */
const arch = (cx: number, foot: number, half: number, height: number) =>
  `M${(cx - half).toFixed(2)} ${foot}V${(foot - height + half).toFixed(2)}A${half} ${half} 0 0 1 ${(cx + half).toFixed(2)} ${(foot - height + half).toFixed(2)}V${foot}Z`;

// wrench, along its own axis, jaw to the upper right
const wr = placed([15, 9], -45);
const wp = (u: number, v: number) => n(wr([u, v]));
const R = 7.3;

const eye: XY = [12.7, 11.2];

const pen = placed([5.5, 16.9], -45, 0.96);

export const serviceShapes: Record<ServiceGlyph, IconShape> = {
  web: {
    face:
      poly([3.8, 6.4], [18.4, 6.4], [18.4, 10.6], [1.6, 10.6], [1.6, 8.6]) +
      disc(5.4, 8.6, 0.95) +
      disc(8.4, 8.6, 0.95) +
      block(1.6, 11.9, 18.4, 22.4) +
      block(3.8, 14, 11, 20.3) +
      block(12.6, 14.4, 16.4, 16.2) +
      block(12.6, 18, 16.4, 19.8),
    shade: "M6.8 1.6H20.4L22.4 3.6V17.4H19.7V5.1H6.8Z",
    accent: block(5.1, 15.3, 9.7, 19),
  },
  mobile: {
    face:
      "M2 1.8H14.8V8.9H12.6V4H4.2V17.5H14.8V22.2H2Z" +
      block(6.5, 19.3, 10.3, 20.6),
    shade: block(5.5, 5.3, 11.3, 8.9),
    accent: block(8.2, 10.2, 22, 16.2),
  },
  store: {
    face:
      "M4.4 2.2H7.9L6 9V11A2.1 2.1 0 0 1 1.8 11V9Z" +
      "M10.4 2.2H13.6L14.1 9V11A2.1 2.1 0 0 1 9.9 11V9Z" +
      "M16.1 2.2H19.6L22.2 9V11A2.1 2.1 0 0 1 18 11V9Z" +
      "M3.4 14.4H5.7V19.6H18.3V14.4H20.6V22H3.4Z",
    shade:
      "M7.9 2.2H10.4L9.9 9V11A1.95 1.95 0 0 1 6 11V9Z" +
      "M13.6 2.2H16.1L18 9V11A1.95 1.95 0 0 1 14.1 11V9Z",
    accent: block(7.2, 14.4, 16.8, 18.2),
  },
  design: {
    face: "M10.8 1.6H13.2V3.1A3.8 3.8 0 0 1 14.2 9.4L12 11.8L4.2 22.4L2.4 19.1L8.7 8.1A3.8 3.8 0 0 1 10.8 3.1Z",
    shade: poly(
      [14.2, 9.4],
      [15.3, 8.1],
      [21.6, 19.1],
      [19.8, 22.4],
      [12, 11.8],
    ),
    accent: ringPiece([12, 5], 15, 17.3, 75, 105),
  },
  agent: {
    face: `M${n(polar(eye, 9.6, 170))}A9.6 9.6 0 0 1 ${n(polar(eye, 9.6, 300))}L${n(polar(eye, 6, 300))}A6 6 0 0 0 ${n(polar(eye, 6, 120))}L${n(polar(eye, 9.6, 120))}L2 22.2Z`,
    shade: ringPiece(eye, 6, 9.6, 300, 480),
    accent: pupil(eye, 4.5),
  },
  // A filing cabinet, its middle drawer pulled open.
  system: {
    face:
      block(2.6, 1.8, 16.8, 7.4) +
      block(7.6, 3.7, 11.8, 5.5) +
      block(2.6, 16.6, 16.8, 22.2) +
      block(7.6, 18.5, 11.8, 20.3),
    shade: "M16.8 1.8L21.4 3.6V20.4L16.8 22.2V16.6H19.1V7.4H16.8Z",
    accent: block(1.6, 8.7, 17.8, 15.3) + block(7.2, 11.1, 12.2, 12.9),
  },
  integration: {
    face: poly(
      [4.4, 2.4],
      [11.35, 2.4],
      [11.35, 8.26],
      [4.3, 4.95],
      [4.3, 19.05],
      [11.35, 15.74],
      [11.35, 21.6],
      [1.8, 21.6],
      [1.8, 5],
    ),
    shade: poly(
      [12.65, 2.4],
      [22.2, 2.4],
      [22.2, 19],
      [19.6, 21.6],
      [12.65, 21.6],
      [12.65, 15.74],
      [19.7, 19.05],
      [19.7, 4.95],
      [12.65, 8.26],
    ),
    accent: poly(
      [5.6, 7],
      [12, 10],
      [18.4, 7],
      [18.4, 17],
      [12, 14],
      [5.6, 17],
    ),
  },
  // Rows of a results list, all one length so they never read as a chart.
  seo: {
    face: disc(10.7, 10.7, 9.2) + disc(10.7, 10.7, 7.2),
    shade:
      poly([15.2, 17.9], [17.9, 15.2], [22.5, 19.8], [19.8, 22.5]) +
      block(7.1, 6, 14.3, 8) +
      block(7.1, 13.4, 14.3, 15.4),
    accent: block(7.1, 9.3, 14.3, 12.1),
  },
  hosting: {
    face:
      block(4.9, 1.8, 13.9, 7.7) +
      arch(7.6, 6, 0.95, 2.7) +
      arch(11.2, 6, 0.95, 2.7) +
      block(4.2, 9, 15, 14.9) +
      arch(9.6, 14.9, 2.5, 4.5) +
      block(3.4, 16.2, 16, 22.2) +
      arch(6.5, 22.2, 1.1, 3.9) +
      arch(11.6, 22.2, 1.1, 3.9),
    shade:
      block(13.9, 3.7, 18.2, 7.7) +
      block(15, 9, 19.6, 14.9) +
      block(16, 16.2, 20.6, 22.2),
    accent: arch(9.6, 14.9, 1.2, 3.2),
  },
  support: {
    face: `M${wp(6.26, -3.76)}A${R} ${R} 0 0 0 ${wp(-6.9, -2.4)}L${wp(-16.4, -2.4)}L${wp(-16.4, 0)}L${wp(-3.8, 0)}L${wp(-1.6, -3.76)}Z`,
    shade: `M${wp(6.26, 3.76)}A${R} ${R} 0 0 1 ${wp(-6.9, 2.4)}L${wp(-16.4, 2.4)}L${wp(-16.4, 0)}L${wp(-3.8, 0)}L${wp(-1.6, 3.76)}Z`,
    accent: poly(
      ...[0, 60, 120, 180, 240, 300].map((a) => wr(polar([0.6, 0], 2.9, a))),
    ),
  },
  identity: {
    face:
      markV.lit +
      band(eyeAt, IN, OUT, ringLeft, cut(IN, OUT, 232, -1.3)) +
      band(eyeAt, IN, OUT, cut(IN, OUT, 232, 1.3), cut(IN, OUT, 288, -1.3)) +
      pupil(markV.at([-0.141, 0.1292]), 2.5),
    shade: markV.turned,
    accent: band(eyeAt, IN, OUT, cut(IN, OUT, 288, 1.3), ringRight),
  },
  film: {
    face:
      poly([4.4, 10.7], [15.2, 10.7], [15.2, 21.6], [1.8, 21.6], [1.8, 13.3]) +
      disc(5.4, 5.6, 3.8) +
      disc(5.4, 5.6, 1.1),
    shade: disc(13.3, 6.5, 2.9),
    accent: poly([16.6, 14.2], [22.2, 11], [22.2, 21.4], [16.6, 18.2]),
  },
  // The frames of a short film, fanned out from one corner.
  motion: {
    face: poly([9.99, 18.5], [6.96, 6.35], [12.42, 4.99], [11.03, 18.24]),
    shade: poly([7.85, 19.45], [1.6, 10.19], [5.87, 7.32], [8.74, 18.86]),
    accent:
      poly([12.33, 18.34], [13.77, 4.55], [22.39, 5.45], [20.95, 19.24]) +
      poly([15.56, 9.09], [19.94, 12.16], [15.01, 14.26]),
  },
  social: {
    face:
      block(1.8, 1.8, 11.3, 11.3) +
      poly([5, 4], [9, 6.5], [5, 9]) +
      block(1.8, 12.7, 11.3, 22.2) +
      disc(6.55, 17.45, 2.3) +
      block(12.7, 12.7, 22.2, 22.2) +
      "M17.45 20L14.7 17.2A1.7 1.7 0 0 1 17.45 15.4A1.7 1.7 0 0 1 20.2 17.2Z",
    accent: poly([12.7, 1.8], [19.4, 3.4], [19.4, 9.7], [12.7, 11.3]),
  },
  ads: {
    face:
      poly([1.6, 1.9], [22.4, 4.9], [22.4, 15.5], [1.6, 16.9]) +
      poly([3.7, 4.3], [20.4, 6.7], [20.4, 13.6], [3.7, 14.75]),
    shade:
      poly([5, 16.67], [7.8, 16.48], [7.8, 22.4], [5, 22.4]) +
      poly([15.4, 15.97], [18, 15.8], [18, 21], [15.4, 21]),
    accent: poly([5.1, 5.95], [19, 7.95], [19, 12.3], [5.1, 13.25]),
  },
  writing: {
    face: poly(
      ...(
        [
          [-0.4, 1.6],
          [5.6, -2.8],
          [19.8, -2.8],
          [19.8, 0],
          [6.4, 0],
        ] as const
      ).map(pen),
    ),
    shade: poly(
      ...(
        [
          [-0.4, 1.6],
          [6.4, 0],
          [19.8, 0],
          [19.8, 2.8],
          [6.4, 2.8],
        ] as const
      ).map(pen),
    ),
    accent:
      "M1.8 19.2C5.6 22.9 9.6 18.7 13 18.2C16 17.8 17.4 20.1 22 17.1V20.2C17 22.7 15.8 20.8 13.2 21.2C10.4 21.6 6 23.3 1.8 21.7Z",
  },
};
