import type { ReactElement } from "react";

import { shapes as webShapes, WebScene } from "@/components/brand/scenes/web";
import type { Dictionary } from "@/lib/i18n/dictionary";

import type { ArtLayer, ArtShape } from "./kit";

// Every piece of art, in one list (spec 0020, AC-1, AC-6, AC-9): the kit
// and budget tests walk it, and the design page shows it. A new piece is
// added here, or it is neither tested nor shown.

export interface ArtPiece {
  name: string;
  layer: ArtLayer;
  shapes: () => ArtShape[];
  /** Renders the piece with `dictionary.art` in one language. */
  render: (
    words: Dictionary["art"],
    options?: { crop?: boolean },
  ) => ReactElement;
}

export const scenes: readonly ArtPiece[] = [
  {
    name: "web",
    layer: "scene",
    shapes: webShapes,
    render: (words, options) => <WebScene words={words} crop={options?.crop} />,
  },
];

export const artPieces: readonly ArtPiece[] = [...scenes];

/** Raw markup budgets per instance, in bytes (spec 0020, AC-6). */
export const artBudgets: Record<ArtLayer, number> = {
  hero: 24 * 1024,
  scene: 12 * 1024,
  mark: 1.5 * 1024,
};
