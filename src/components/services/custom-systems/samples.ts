import type { FieldName } from "./machine-state";

// The invented numbers on the machine's screens (spec 0023.5), one time for
// both languages, so the two pages never differ. Their names are in words.ts.

export interface Sample {
  /** People on file. */
  people: number;
  /** What is left of each thing, and how much there is when it is full. */
  stock: readonly { left: number; of: number }[];
  /** How many of the first thing one entry takes. */
  uses: number;
  paid: number;
  waiting: number;
  /** The last seven days, today last. */
  week: readonly number[];
}

export const samples: Readonly<Record<FieldName, Sample>> = {
  clinic: {
    people: 248,
    stock: [
      { left: 34, of: 40 },
      { left: 12, of: 40 },
      { left: 26, of: 40 },
    ],
    uses: 0,
    paid: 14,
    waiting: 3,
    week: [18, 22, 16, 25, 21, 9, 17],
  },
  charity: {
    people: 512,
    stock: [
      { left: 60, of: 90 },
      { left: 22, of: 90 },
      { left: 41, of: 90 },
    ],
    uses: 0,
    paid: 37,
    waiting: 6,
    week: [12, 9, 15, 11, 18, 4, 13],
  },
  store: {
    people: 1130,
    stock: [
      { left: 18, of: 30 },
      { left: 7, of: 30 },
      { left: 24, of: 30 },
    ],
    uses: 1,
    paid: 29,
    waiting: 8,
    week: [31, 27, 35, 29, 40, 46, 33],
  },
  events: {
    people: 186,
    stock: [
      { left: 320, of: 400 },
      { left: 38, of: 50 },
      { left: 6, of: 8 },
    ],
    uses: 0,
    paid: 11,
    waiting: 5,
    week: [3, 2, 4, 6, 7, 5, 3],
  },
};
