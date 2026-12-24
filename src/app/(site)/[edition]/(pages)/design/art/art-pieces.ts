import type { EmblemName } from "@/components/brand/emblems/door-emblem";
import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";
import { renderedPieces, type RenderedName } from "@/lib/brand/rendered-art";

// What the art page shows, sorted from the lists the site itself uses (spec
// 0021, AC-11), so a new piece shows here by itself. A name no other group
// asks for lands in the last one.

const names = Object.keys(renderedPieces) as RenderedName[];

/** The door emblems: the pieces with a moving light of their own. */
export const emblems = names.filter((name): name is EmblemName =>
  Boolean(renderedPieces[name].dark.moving),
);

/** The service scenes by door, in the order the Studio lists them. */
export const scenes = {
  built: builtServiceGlyphs.map(({ value }) => value),
  seen: seenServiceGlyphs.map(({ value }) => value),
} as const;

export const doors = ["built", "seen"] as const;
export type Door = (typeof doors)[number];

const isStage = (name: string) => /-process-\d+$/.test(name);

/** The blocks of glass behind the shared numbers. */
export const numbers = names.filter((name) => name.startsWith("number-"));

const elsewhere = new Set<string>([
  ...emblems,
  ...scenes.built,
  ...scenes.seen,
  ...numbers,
]);

/** Pages and lists with nothing to show, and anything new. */
export const states = names.filter(
  (name) => !elsewhere.has(name) && !isStage(name),
);

/** How many steps each process row is shown with (AC-R8 allows 2 to 6). */
export const processSteps = [6, 3, 2] as const;
