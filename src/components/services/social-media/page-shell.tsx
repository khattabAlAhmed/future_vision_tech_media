"use client";

import type { ReactNode } from "react";

import "../shared/base.css";
import "../shared/answers.css";
import "./stage.css";
import "./sections.css";

import { MonthProvider } from "./month-provider";
import { background, percent, withVars } from "./parts";
import {
  boxPictures,
  friezePicture,
  houses,
  panesPicture,
  stillPictures,
  stillReach,
  thumbsPicture,
} from "./pictures";

const { wide, phone } = houses;
const starts = wide.windows.map(({ box }) => box[0]);
const first = Math.min(...starts);
const last = Math.max(...starts) + (wide.windows[0]?.box[2] ?? 0);

/** What the styles must know of the pictures, so no number is written twice. */
const pictureVars = withVars({
  "--sm-panes": background(panesPicture),
  "--sm-thumbs": background(thumbsPicture),
  "--sm-frieze": background(friezePicture),
  "--sm-dark-wide": background(stillPictures.night.wide),
  "--sm-dark-phone": background(stillPictures.night.phone),
  "--sm-boxes": background(boxPictures.wide),
  "--sm-boxes-phone": background(boxPictures.phone),
  /* The shape of the house, the middle of its windows, and where they begin. */
  "--sm-shape-wide": wide.width / wide.height,
  "--sm-shape-phone": phone.width / phone.height,
  "--sm-middle": ((first + last) / 2).toFixed(4),
  "--sm-edge": (first - 0.045).toFixed(4),
  /* How far the still picture goes past the house, and its width. */
  "--sm-past": percent(stillReach.to - 1),
  "--sm-reach": percent(stillReach.to - stillReach.from),
});

/**
 * Loads the page's styles in one place, in order, and holds the month. The
 * Seen door makes the highlight coral on dark and ink on light.
 */
export function PageShell({ children }: { children: ReactNode }) {
  return (
    <div className="web-page sm-page" data-door="seen" style={pictureVars}>
      <MonthProvider>{children}</MonthProvider>
    </div>
  );
}
