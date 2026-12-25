import type { Direction } from "@/lib/i18n/editions";

// The nine blocks of the "kinds of site" section (spec 0023.1, AC-W11), as
// each kind of site sets them out. The dashboard picks a plan by its name.

/** In the order they are built, which is also the order they move in. */
export const planBlocks = [
  "bar",
  "lead",
  "media",
  "a",
  "b",
  "c",
  "text",
  "act",
  "foot",
] as const;
/** `act` is the amber one: the step the visitor came for. */
export type PlanBlock = (typeof planBlocks)[number];

export const planNames = [
  "company",
  "charity",
  "booking",
  "campaign",
  "magazine",
  "event",
] as const;
export type PlanName = (typeof planNames)[number];

/** On the ground from 0 to 100, `x` from the side where the lines start. */
export interface Block {
  x: number;
  y: number;
  width: number;
  depth: number;
  height: number;
}

export interface Plan {
  blocks: Readonly<Record<PlanBlock, Block>>;
  /** Which blocks stand for the kind's first part, second part and so on. */
  parts: readonly [Part, Part, Part, Part, Part];
}
type Part = readonly PlanBlock[];

const block = (
  x: number,
  y: number,
  width: number,
  depth: number,
  height: number,
): Block => ({ x, y, width, depth, height });

export const plans: Readonly<Record<PlanName, Plan>> = {
  company: {
    blocks: {
      bar: block(0, 0, 100, 6, 3),
      lead: block(0, 9, 56, 20, 8),
      media: block(59, 9, 41, 20, 14),
      a: block(0, 32, 31, 14, 6),
      b: block(34.5, 32, 31, 14, 6),
      c: block(69, 32, 31, 14, 6),
      text: block(0, 49, 62, 12, 4),
      act: block(65, 49, 35, 12, 21),
      foot: block(0, 64, 100, 6, 3),
    },
    parts: [["lead"], ["a", "b", "c"], ["media"], ["text"], ["act"]],
  },
  charity: {
    blocks: {
      bar: block(0, 0, 100, 6, 3),
      lead: block(0, 9, 100, 14, 7),
      media: block(0, 26, 40, 28, 13),
      a: block(43, 26, 27, 12.5, 6),
      b: block(73, 26, 27, 12.5, 6),
      c: block(43, 41.5, 27, 12.5, 6),
      text: block(0, 57, 100, 5, 3),
      act: block(73, 41.5, 27, 12.5, 23),
      foot: block(0, 65, 100, 5, 3),
    },
    parts: [["lead"], ["a", "b"], ["media"], ["c"], ["act"]],
  },
  booking: {
    blocks: {
      bar: block(0, 0, 100, 6, 3),
      lead: block(0, 9, 57, 13, 7),
      media: block(0, 25, 57, 16, 12),
      a: block(0, 44, 31, 10, 6),
      b: block(34.5, 44, 31, 10, 6),
      c: block(69, 44, 31, 10, 6),
      text: block(0, 57, 100, 5, 3),
      act: block(60, 9, 40, 32, 21),
      foot: block(0, 65, 100, 5, 3),
    },
    parts: [["lead"], ["media"], ["a", "b", "c"], ["text"], ["act"]],
  },
  campaign: {
    blocks: {
      bar: block(20, 0, 60, 4, 3),
      lead: block(20, 6.5, 60, 13, 9),
      media: block(20, 22, 60, 16, 16),
      a: block(20, 47.5, 18, 8, 6),
      b: block(41, 47.5, 18, 8, 6),
      c: block(62, 47.5, 18, 8, 6),
      text: block(20, 40.5, 60, 4.5, 4),
      act: block(20, 58, 60, 7, 22),
      foot: block(20, 67, 60, 3, 2),
    },
    parts: [["lead"], ["media"], ["text"], ["a", "b", "c"], ["act"]],
  },
  magazine: {
    blocks: {
      bar: block(0, 0, 100, 5, 3),
      lead: block(0, 8, 62, 30, 16),
      media: block(0, 41, 30, 20, 8),
      a: block(65, 8, 35, 8, 5),
      b: block(65, 19, 35, 8, 5),
      c: block(65, 30, 35, 8, 5),
      text: block(33, 41, 30, 20, 8),
      act: block(66, 41, 34, 20, 21),
      foot: block(0, 64, 100, 6, 3),
    },
    parts: [["lead"], ["a", "b", "c"], ["media"], ["text"], ["act"]],
  },
  event: {
    blocks: {
      bar: block(0, 0, 100, 6, 3),
      lead: block(0, 9, 100, 18, 14),
      media: block(51, 47, 24, 14, 10),
      a: block(51, 30, 14.5, 14, 8),
      b: block(68.2, 30, 14.5, 14, 8),
      c: block(85.5, 30, 14.5, 14, 8),
      text: block(0, 30, 48, 31, 5),
      act: block(78, 47, 22, 14, 23),
      foot: block(0, 64, 100, 6, 3),
    },
    parts: [["lead"], ["text"], ["a", "b", "c"], ["media"], ["act"]],
  },
};

/** Where one block stands with `x` from the left, for a board drawn in 3D. */
export const placeBlock = (
  plan: PlanName,
  name: PlanBlock,
  dir: Direction,
): Block => {
  const placed = plans[plan].blocks[name];
  return dir === "rtl"
    ? { ...placed, x: 100 - placed.x - placed.width }
    : placed;
};
