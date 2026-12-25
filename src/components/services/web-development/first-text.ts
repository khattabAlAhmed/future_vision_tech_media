// The time until this page showed its first text, for the one line of the "Why
// us" section (spec 0023.1, AC-W6). The numbers section measures more.

export interface FirstPaint {
  /** `startTime` of first-contentful-paint, in milliseconds. */
  paintedAt: number;
  /** When the visitor asked for a page that was prepared ahead of time. */
  activatedAt: number;
  /** The tab was in the background before it painted. */
  wasHidden: boolean;
}

/** In seconds, or nothing when the number would say something untrue. */
export function firstTextSeconds(paint: FirstPaint): string | null {
  const seconds = (paint.paintedAt - paint.activatedAt) / 1000;
  if (paint.wasHidden || !(seconds >= 0.01)) return null;
  return seconds.toFixed(seconds < 0.1 ? 2 : 1);
}
