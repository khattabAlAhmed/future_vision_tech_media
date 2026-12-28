// The sample shoot day (spec 0023.7, AC-V10): its hours. The words
// of the same rows are in words.ts, the colours of the sky in sections.css.

export interface Hour {
  /** On a clock of 24 hours. */
  at: number;
  /** Dark enough for light text. */
  isNight?: true;
}

export const hours: readonly Hour[] = [
  { at: 5.25, isNight: true },
  { at: 6 },
  { at: 8 },
  { at: 10 },
  { at: 12 },
  { at: 14 },
  { at: 17 },
  { at: 18.5, isNight: true },
];

const least = 0.75;

/** A row is as tall as the time until the next one: 84 to 150 pixels. */
export const rowHeights: readonly number[] = hours.map(({ at }, i) => {
  const next = hours[i + 1]?.at ?? at + least;
  const share = Math.min(1, Math.max(0, (next - at - least) / 2.25));
  return Math.round(84 + 66 * share);
});
