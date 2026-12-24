import { vCorners } from "@/components/hero/v3d/geometry";

type Corner = readonly [number, number];

const slope = ([x1, y1]: Corner, [x2, y2]: Corner) =>
  Math.abs((y2 - y1) / (x2 - x1));

const degrees = (value: number) => (Math.atan(value) * 180) / Math.PI;

/** How far a cut goes down for each step across. */
export const V_SLOPE = slope(vCorners.point, vCorners.rightBase);

/** The underside of the logo's right wing, about 35.7 degrees: every cut follows it. */
export const V_EDGE = degrees(V_SLOPE);

/** The V's three edge angles from the horizontal: that underside, then the tops of the right and the left wing. */
export const vEdgeAngles = [
  V_EDGE,
  degrees(slope(vCorners.valley, vCorners.rightTip)),
  degrees(slope(vCorners.valley, vCorners.leftTip)),
] as const;
