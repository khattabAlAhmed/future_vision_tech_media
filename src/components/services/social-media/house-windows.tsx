import type { CSSProperties } from "react";

import { withVars, percent } from "./parts";
import { houses, type HouseWindow } from "./pictures";

// Where the thirty windows stand over the picture of the house, on a wide
// screen and on a phone.

const placeOf = (
  { box: [left, top, width, height], sill }: HouseWindow,
  view: "" | "p",
) =>
  ({
    [`--sm-${view}l`]: percent(left),
    [`--sm-${view}t`]: percent(top),
    [`--sm-${view}w`]: percent(width),
    [`--sm-${view}h`]: percent(height),
    [`--sm-${view}s`]: percent((sill - top) / height),
  }) as const;

/** The place of each window as CSS properties, day 1 first. */
export const windowPlaces: readonly CSSProperties[] = houses.wide.windows.map(
  (wide, i) =>
    withVars({
      ...placeOf(wide, ""),
      ...placeOf(houses.phone.windows[i] ?? wide, "p"),
    }),
);

/** What stands in a window where no canvas can draw. */
export const Glow = () => (
  <i className="sm-glow">
    <i />
  </i>
);
