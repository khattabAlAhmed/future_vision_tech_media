import { vCorners } from "@/components/hero/v3d/geometry";

const [x1, y1] = vCorners.point;
const [x2, y2] = vCorners.rightBase;

/** The underside of the logo's right wing, about 35.7 degrees: every cut follows it. */
export const V_EDGE = (Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI;

/** How far a cut goes down for each step across. */
export const V_SLOPE = (y2 - y1) / (x2 - x1);
