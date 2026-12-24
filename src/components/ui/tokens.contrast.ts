import type { ColorToken, TokenBlock } from "./resolve-tokens";

// Every text and control pair a component can produce (spec 0004, AC-4).
// Token names only: the hex values come from globals.css through
// resolveTokens, so there is one source. 4.5 for text, 3 for UI parts.

/**
 * Coral, the Seen world's accent (spec 0019, AC-1). Every pair is also
 * checked with it on :root, so no shared rule breaks under either accent.
 */
export const alternateAccent = { "--accent": "var(--color-coral-400)" };

export interface ContrastPair {
  name: string;
  fg: ColorToken;
  bg: ColorToken;
  block: TokenBlock;
  min: 4.5 | 3;
}

interface PairRule {
  name: string;
  fg: ColorToken;
  bg: ColorToken[];
  blocks: TokenBlock[];
  min: 4.5 | 3;
}

const surfaces: ColorToken[] = ["surface", "surface-raised"];
const allTones: TokenBlock[] = ["dark", "light", "dark-more", "light-more"];

const rules: PairRule[] = [
  { name: "text", fg: "ink", bg: surfaces, blocks: allTones, min: 4.5 },
  {
    name: "muted text",
    fg: "ink-muted",
    bg: surfaces,
    blocks: allTones,
    min: 4.5,
  },
  {
    name: "link",
    fg: "link",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 4.5,
  },
  {
    name: "field error",
    fg: "danger",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 4.5,
  },
  {
    name: "Built highlight",
    fg: "highlight",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 4.5,
  },
  {
    name: "Seen highlight",
    fg: "highlight",
    bg: surfaces,
    blocks: ["seen-dark", "seen-light"],
    min: 4.5,
  },
  {
    name: "text on accent",
    fg: "on-accent",
    bg: ["accent"],
    blocks: ["dark", "light"],
    min: 4.5,
  },
  {
    name: "control border",
    fg: "line",
    bg: surfaces,
    blocks: allTones,
    min: 3,
  },
  {
    name: "focus ring",
    fg: "focus",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 3,
  },
  {
    name: "primary button border",
    fg: "ink",
    bg: surfaces,
    blocks: ["light"],
    min: 3,
  },
  {
    name: "primary button fill",
    fg: "accent",
    bg: surfaces,
    blocks: ["dark"],
    min: 3,
  },
  // The Seen world (spec 0019, AC-1, AC-4): coral fills with ink text, and
  // Seen highlights (coral on dark, ink on light, never coral on paper).
  {
    name: "Seen world text on accent",
    fg: "on-accent",
    bg: ["accent"],
    blocks: ["world-seen-dark", "world-seen-light"],
    min: 4.5,
  },
  {
    name: "Seen world button fill",
    fg: "accent",
    bg: surfaces,
    blocks: ["world-seen-dark"],
    min: 3,
  },
  {
    name: "Seen world highlight",
    fg: "highlight",
    bg: surfaces,
    blocks: ["world-seen-dark", "world-seen-light"],
    min: 4.5,
  },
  {
    name: "Seen letterbox text",
    fg: "ink",
    bg: ["letterbox"],
    blocks: ["world-seen-dark"],
    min: 4.5,
  },
  {
    name: "Seen iris ring",
    fg: "iris-ring",
    bg: ["letterbox", "surface"],
    blocks: ["world-seen-dark"],
    min: 3,
  },
  // The Built drawings (spec 0019, AC-4): labels are text, lines are parts.
  {
    name: "Built drawing label",
    fg: "drawing-label",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 4.5,
  },
  {
    name: "Built drawing line",
    fg: "drawing-line",
    bg: surfaces,
    blocks: ["dark", "light"],
    min: 3,
  },
  // The art system (spec 0020, AC-7): linework is a part, notes are text.
  {
    name: "Art line",
    fg: "art-line",
    bg: surfaces,
    blocks: allTones,
    min: 3,
  },
  {
    name: "Art note",
    fg: "art-note",
    bg: surfaces,
    blocks: allTones,
    min: 4.5,
  },
  // The icons (spec 0021.2, AC-I5): the accent part, on every page ground.
  {
    name: "Icon accent",
    fg: "icon-accent",
    bg: surfaces,
    blocks: [
      ...allTones,
      "seen-dark",
      "seen-light",
      "world-seen-dark",
      "world-seen-light",
    ],
    min: 3,
  },
];

export const contrastPairs: ContrastPair[] = rules.flatMap((rule) =>
  rule.blocks.flatMap((block) =>
    rule.bg.map((bg) => ({
      name: rule.name,
      fg: rule.fg,
      bg,
      block,
      min: rule.min,
    })),
  ),
);
