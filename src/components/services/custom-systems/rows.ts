// The rows under the roller (spec 0023.5, AC-C7). Pure. The words of each row
// are in words.ts, in the same order.

export const rowStates = ["ok", "merged", "check"] as const;
/** Ready, joined with the row above it, or waiting for the client. */
export type RowState = (typeof rowStates)[number];

export const rowPlan: readonly {
  state: RowState;
  /** The columns that came without their value. */
  gaps: readonly number[];
}[] = [
  { state: "ok", gaps: [] },
  { state: "merged", gaps: [] },
  { state: "ok", gaps: [] },
  { state: "check", gaps: [1, 3] },
  { state: "ok", gaps: [] },
  { state: "ok", gaps: [] },
  { state: "check", gaps: [2] },
];

/** How many rows of each kind the roller has passed. */
export function tally(passed: number): Record<RowState, number> {
  const count = (state: RowState) =>
    rowPlan.slice(0, passed).filter((row) => row.state === state).length;
  return { ok: count("ok"), merged: count("merged"), check: count("check") };
}

/** It comes to rest under the last row, so far down beside its height. */
export const restBelow = 0.56;

/** The whole way of the roller, in pixels. */
export const travelOf = (row: number, bar: number) =>
  rowPlan.length * row + restBelow * bar;

/** How many rows lie behind the roller. `at` goes from 0 to 1. */
export function passedAt(at: number, row: number, bar: number): number {
  if (row <= 0) return rowPlan.length;
  const rows = Math.floor((at * travelOf(row, bar)) / row + 0.3);
  return Math.min(Math.max(rows, 0), rowPlan.length);
}
