import type { Paint } from "./color";
import type { WindowName } from "./pictures";

// The glass of the window (spec 0023.6, AC-B2): the eight pieces, the three
// colours they fill, and where the example starts.

/** In the order of the picture of the pieces (`glassPicture`). */
export const glassNames = [
  "ruby",
  "coral",
  "honey",
  "leaf",
  "sea",
  "night",
  "plum",
  "ink",
] as const;
export type GlassName = (typeof glassNames)[number];

/** The same colour on the sign, the card and the box. */
export const glassColors: Readonly<Record<GlassName, Paint>> = {
  ruby: 0xb3223a,
  coral: 0xf0644c,
  honey: 0xf2a541,
  leaf: 0x2f8a5b,
  sea: 0x1fa7b5,
  night: 0x23478f,
  plum: 0x6c3a86,
  ink: 0x17383a,
};

/** The three colours of the identity. The window's milk glass never changes. */
export const groups = ["a", "b", "c"] as const;
export type Group = (typeof groups)[number];
export type Glasses = Readonly<Record<Group, GlassName>>;

export interface Identity extends Glasses {
  shape: WindowName;
}

export const firstIdentity: Identity = {
  shape: "branch",
  a: "ruby",
  b: "honey",
  c: "sea",
};

/** What the button that suggests colours goes through, one after another. */
export const suggestions: readonly Glasses[] = [
  { a: "night", b: "honey", c: "coral" },
  { a: "honey", b: "leaf", c: "ruby" },
  { a: "plum", b: "coral", c: "honey" },
  { a: "sea", b: "coral", c: "ink" },
  { a: "ink", b: "honey", c: "sea" },
  { a: "ruby", b: "honey", c: "sea" },
];

/** From this contrast up the name on the sign is clear. */
export const clearFrom = 4.5;
/** Two glasses nearer to each other than this look alike. */
export const tooNear = 0.14;
