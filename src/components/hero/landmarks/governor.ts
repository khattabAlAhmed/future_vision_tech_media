// Keeps the live scene quick (spec 0022, AC-10): it draws fewer pixels when
// frames run long, tries more when they do not, and gives the scene up when
// even the fewest are too many. Pure: a state in, a state out.

/** Never fewer than half the pixels of a side. */
export const leastScale = 0.5;

/** Milliseconds a frame may take, on average, before the picture shrinks. */
const slow = 21;
/** Under this the screen's own speed is met, so there may be room for more. */
const quick = 17.6;
/** At the least scale, slower than this for `patience` frames is too slow. */
const hopeless = 42;
const patience = 150;
/** This many frames over `slow` in a row, so one stall changes nothing. */
const lasting = 45;
/** After this many good frames, what once ran long may be tried again. */
const forgiven = 3600;

export interface Pace {
  scale: number;
  /** The most the screen deserves. */
  limit: number;
  /** The most to try now: under the last scale that ran long. */
  most: number;
  average: number;
  /** Frames since the scale last changed. */
  frames: number;
  /** Frames in a row over `slow`. */
  late: number;
  /** Frames in a row that were hopeless. */
  bad: number;
  /** True once the still picture should come back. */
  over: boolean;
}

export const startPace = (scale: number, most: number, limit = most): Pace => ({
  scale,
  limit,
  most,
  average: 16.7,
  frames: 0,
  late: 0,
  bad: 0,
  over: false,
});

/** After one more frame that took `ms`. */
export function nextPace(pace: Pace, ms: number): Pace {
  // One long stop (a page task, a tab switch) says nothing about drawing.
  const average = pace.average + (Math.min(ms, 80) - pace.average) * 0.06;
  const frames = pace.frames + 1;
  const { scale, most, limit } = pace;
  const late = average > slow ? pace.late + 1 : 0;

  if (scale <= leastScale && average > hopeless) {
    const bad = pace.bad + 1;
    return { ...pace, average, frames, late, bad, over: bad > patience };
  }
  if (late > lasting && scale > leastScale) {
    const less = Math.max(leastScale, scale * 0.86);
    // What just ran long is not tried again.
    const top = Math.max(less, Math.min(most, scale * 0.92));
    return startPace(less, top, limit);
  }
  if (average < quick && frames > 300 && scale < most * 0.98)
    return { ...startPace(Math.min(most, scale * 1.1), most, limit), average };
  const isForgiven = average < quick && frames > forgiven && most < limit;
  return {
    ...pace,
    most: isForgiven ? limit : most,
    average,
    frames,
    late,
    bad: 0,
  };
}

/**
 * The scale to start at, from how long whole frames took at `scale` before
 * anybody saw them: as sharp as leaves a third of each frame free.
 */
export function firstScale(ms: number, scale: number, most: number): number {
  const wanted = scale * Math.sqrt(11 / Math.max(ms, 1));
  return Math.min(most, Math.max(0.75, Math.min(wanted, 1.25)));
}
