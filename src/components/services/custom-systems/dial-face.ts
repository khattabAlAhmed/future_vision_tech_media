import type { Point } from "../shared/pictures";
import { dialPictures } from "./pictures";

// Where the needle points for each stage (spec 0023.5, AC-C10). Pure.

const { dial, needle } = dialPictures;
const { width, height } = dial.avif;
const [centerX, centerY] = dial.center;

/** The angle of a point of the dial from its middle, 0 straight up. */
const angleOf = ([x, y]: Point) =>
  (Math.atan2((x - centerX) * width, (centerY - y) * height) * 180) / Math.PI;

const angles = dial.studs.map(angleOf);

/** Up to six stages have a stud each. More stages share the same arc. */
export const hasStuds = (stages: number) => stages <= dial.studs.length;

/** The needle's angle at each stage, in degrees. */
export function needleAngles(stages: number): number[] {
  const [first = 0, last = 0] = [angles[0], angles.at(-1)];
  return Array.from({ length: stages }, (_, i) =>
    Number(
      (hasStuds(stages)
        ? (angles[i] ?? first)
        : first + ((last - first) * i) / (stages - 1)
      ).toFixed(2),
    ),
  );
}

/** The needle is so wide, beside the dial, that its tip reaches the studs. */
const needleWidth = (() => {
  const [x, y] = dial.studs[2] ?? dial.center;
  const reach = Math.hypot(x - centerX, ((y - centerY) * height) / width);
  const form = needle.avif.height / needle.avif.width;
  return (reach - 0.024) / ((needle.pivot[1] - needle.tip[1]) * form);
})();

const percent = (value: number) => `${(value * 100).toFixed(3)}%`;

/** Where the needle's picture lies on the dial's. */
export const needlePlace = {
  left: percent(centerX - needle.pivot[0] * needleWidth),
  top: percent(
    centerY -
      ((needle.pivot[1] * needleWidth * needle.avif.height) /
        needle.avif.width) *
        (width / height),
  ),
  width: percent(needleWidth),
  transformOrigin: `${percent(needle.pivot[0])} ${percent(needle.pivot[1])}`,
};

/** Where a stud is, and which way is out from the middle of the dial. */
export const studPlace = (stud: Point) => {
  const angle = (angleOf(stud) * Math.PI) / 180;
  return {
    place: { left: percent(stud[0]), top: percent(stud[1]) },
    out: {
      "--x": Number(Math.sin(angle).toFixed(3)),
      "--y": Number((-Math.cos(angle)).toFixed(3)),
    },
  };
};
