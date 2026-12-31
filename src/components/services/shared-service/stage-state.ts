// The stages of the work and the film (spec 0023.9, AC-I5, AC-I6). Pure. One
// number, the place, runs from 0, the empty base, to `count`, the finished
// piece. The handle, the film and the list all follow it.

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** The stage nearest to a place. The empty base is not a stage. */
export const nearestStage = (place: number, count: number): number =>
  clamp(Math.round(place), 1, count);

/**
 * The frame of the empty base, then the one each stage rests at. A stage rests
 * where the film itself does. When there are more stages than such rests, the
 * stages between two of them share the way evenly, so none has another's frame.
 */
export function stageFrames(count: number, rests: readonly number[]): number[] {
  const parts = rests.length - 1;
  const start = rests[0] ?? 0;
  const end = rests[parts] ?? start;
  if (count <= parts) {
    const nearest = (frame: number) =>
      rests.reduce((best, rest) =>
        Math.abs(rest - frame) <= Math.abs(best - frame) ? rest : best,
      );
    return Array.from({ length: count + 1 }, (_, stage) =>
      stage === 0 ? start : nearest((stage / count) * end),
    );
  }
  const own = rests.map((frame, i) => ({
    stage: Math.round((i / parts) * count),
    frame,
  }));
  return Array.from({ length: count + 1 }, (_, stage) => {
    const from = own.findLast((rest) => rest.stage <= stage);
    const to = own.find((rest) => rest.stage >= stage);
    if (!from || !to || from.stage === to.stage) return from?.frame ?? start;
    const share = (stage - from.stage) / (to.stage - from.stage);
    return Math.round(from.frame + (to.frame - from.frame) * share);
  });
}

/** A place as a moment of the film: a frame, or a point between two. */
export function momentAt(place: number, frames: readonly number[]): number {
  const stage = clamp(Math.floor(place), 0, Math.max(0, frames.length - 2));
  const from = frames[stage] ?? 0;
  const to = frames[stage + 1] ?? from;
  return from + (to - from) * (place - stage);
}

/**
 * What to ask for first: the frames the stages rest at, from the finished one,
 * then the middle of every gap, then the middle of what is left.
 */
export function loadOrder(frames: readonly number[]): number[] {
  const rests = restFrames(frames);
  const sorted = rests.toSorted((a, b) => a - b);
  const gaps = sorted.flatMap((from, i): [number, number][] => {
    const to = sorted[i + 1];
    return to === undefined ? [] : [[from, to]];
  });
  const middles: number[] = [];
  // The list grows while it is walked, so every round halves all the gaps.
  for (const [from, to] of gaps) {
    const middle = (from + to) >> 1;
    if (middle === from) continue;
    middles.push(middle);
    gaps.push([from, middle], [middle, to]);
  }
  return [...rests, ...middles];
}

/** The frames the stages rest at, once each, the finished one first. */
export const restFrames = (frames: readonly number[]): number[] => [
  ...new Set([...frames.slice(-1), ...frames]),
];

/**
 * The handle rests over the middle of a stage's own column, never between two.
 * So the first half column holds the whole first stage of the work.
 */
export const trackAt = (place: number): number =>
  place < 1 ? place / 2 : place - 0.5;

/** The other way: the place under a point of the track, in columns. */
export const placeAt = (track: number): number =>
  track < 0.5 ? track * 2 : track + 0.5;

/** Between a machine and a hand: soft at both ends, even in the middle. */
export const ease = (share: number): number =>
  share * 0.45 + share * share * (3 - 2 * share) * 0.55;
