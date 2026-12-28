import type { Locale } from "@/lib/i18n/editions";

import { fanPictures } from "./pictures";

// The window of six panes beside the steps (spec 0023.6, AC-B10). Its panes
// light up from the side where a line begins.

const paneCount = fanPictures.panes.length;

/** The pictures and the middles of the panes, in reading order. */
export const fanPanes = (locale: Locale) => {
  const panes = fanPictures.panes.map((picture, i) => ({
    picture,
    center: fanPictures.centers[i] ?? ([0.5, 0.5] as const),
  }));
  return locale === "ar" ? panes.reverse() : panes;
};

/**
 * How many panes are lit at a stage, counted from 0 (-1 is before the first).
 * The dashboard may hold fewer stages or more, and the last one always lights
 * the whole window.
 */
export const litPanes = (stage: number, stageCount: number): number =>
  Math.ceil((Math.min(stage + 1, stageCount) * paneCount) / stageCount);

/** A pane leads to its stage only where each has one of its own. */
export const hasOwnPane = (stageCount: number): boolean =>
  stageCount === paneCount;
