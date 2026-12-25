// The names that the sample site is built from (spec 0023.1, AC-W7 to AC-W9),
// apart from its text in sample.ts, so a client part can use them without
// downloading both languages and both markets.

/** The sample's screen sizes, themes and seasons. */
export const sampleSizes = ["phone", "tablet", "computer"] as const;
export type SampleSize = (typeof sampleSizes)[number];
export const sampleThemes = ["day", "night", "ramadan"] as const;
export type SampleTheme = (typeof sampleThemes)[number];
export type SampleSeason = "usual" | "ramadan";
/** Night is the same season as day: only Ramadan changes the words. */
export const seasonOf = (theme: SampleTheme): SampleSeason =>
  theme === "ramadan" ? "ramadan" : "usual";

/** What the roastery's site says about itself, in the order of its page. */
export const sampleFacts = [
  "origin",
  "roast",
  "ship",
  "cafes",
  "taste",
  "visit",
] as const;
export type SampleFact = (typeof sampleFacts)[number];

/** The three that also show on the small site of the bench. */
export const benchFacts = [
  "origin",
  "roast",
  "ship",
] as const satisfies readonly SampleFact[];

/** `.example` is reserved for examples, so nobody can own this address. */
export const sampleAddress = "suhail.example";
