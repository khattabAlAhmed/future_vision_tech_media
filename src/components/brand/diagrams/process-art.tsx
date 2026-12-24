import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { twoDigits } from "@/components/worlds/indexes";
import { cn } from "@/lib/cn";
import type { RenderedName } from "@/lib/brand/rendered-art";

// The process art (spec 0021.1, AC-R8): one object being made, a picture for
// each step, in a row over the step list. The pictures never mirror; the row
// follows the reading direction by itself. The list below stays the real
// content, so all of this is decoration.

/** The stages each door's object is drawn in, the last one finished. */
const stages = [1, 2, 3, 4, 5, 6] as const;
type Stage = (typeof stages)[number];

/** The stage that step `step` of `steps` shows, both counted from 1. */
export const stageFor = (step: number, steps: number): Stage =>
  stages[Math.ceil((step * stages.length) / steps) - 1] ?? stages.length;

const columns: Record<number, string> = {
  2: "sm:grid-cols-2",
  3: "sm:grid-cols-3",
  4: "sm:grid-cols-4",
  5: "sm:grid-cols-5",
  6: "sm:grid-cols-6",
};

// On a phone two pictures share the row; above that, one for each step, and
// never wider than the CSS lets it grow (art.css).
const sizesFor = (steps: number) =>
  `(min-width: 40rem) min(22rem, ${Math.round(92 / steps)}vw), 45vw`;

/**
 * The pictures over a door's steps. It brings its own triggers, one for each
 * picture. Nothing for one step or more than six.
 */
export function ProcessArt({
  steps,
  side,
}: {
  /** How many steps the list below has. */
  steps: number;
  side: "built" | "seen";
}) {
  if (!columns[steps]) return null;
  return (
    <div
      aria-hidden="true"
      data-process={side}
      className={cn("process-art grid grid-cols-2", columns[steps])}
    >
      {Array.from({ length: steps }, (_, i) => {
        const piece: RenderedName = `${side}-process-${stageFor(i + 1, steps)}`;
        const inner = i > 0 && i < steps - 1;
        return (
          <div
            key={piece}
            className={cn("process-stage", inner && "max-sm:hidden")}
          >
            <ArtTrigger>
              <RenderedArt piece={piece} sizes={sizesFor(steps)} />
            </ArtTrigger>
            <span className="process-number label-mono text-caption" dir="ltr">
              {twoDigits(i + 1)}
            </span>
          </div>
        );
      })}
    </div>
  );
}
