import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { twoDigits } from "@/components/worlds/indexes";
import { cn } from "@/lib/cn";
import { isRendered, type RenderedName } from "@/lib/brand/rendered-art";

import { ProcessStrip, stripCounts } from "./process-strip";

// The process art (spec 0021.1, AC-R8): one object being made, a picture for
// each step, in a row over the step list. The pictures never mirror; the row
// follows the reading direction by itself. The list below stays the real
// content, so all of this is decoration.

/** How many stages each door's object is drawn in. */
export const stageCount = 6;

/** The stage that step `step` of `steps` shows, both counted from 1. */
export const stageFor = (step: number, steps: number): number =>
  Math.ceil((step * stageCount) / steps);

/** A door's six pictures in order, or null until every one is rendered. */
function stagesOf(side: "built" | "seen"): RenderedName[] | null {
  const names = Array.from({ length: stageCount }, (_, i): string =>
    [side, "process", i + 1].join("-"),
  );
  return names.every(isRendered) ? names : null;
}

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
 * picture. Shows the drawn strip of spec 0020 until the door's six are
 * rendered, and nothing for one step or more than six.
 */
export function ProcessArt({
  titles,
  side,
  rtl = false,
}: {
  /** The step titles from the CMS, in order. */
  titles: readonly string[];
  side: "built" | "seen";
  rtl?: boolean;
}) {
  const count = titles.length;
  if (count < stripCounts.min || count > stripCounts.max) return null;
  const stages = stagesOf(side);
  if (!stages)
    return (
      <ArtTrigger>
        <ProcessStrip
          titles={titles}
          rendering={side === "built" ? "drawn" : "lit"}
          rtl={rtl}
        />
      </ArtTrigger>
    );
  return (
    <div
      aria-hidden="true"
      data-process={side}
      className={cn("process-art grid grid-cols-2", columns[count])}
    >
      {titles.map((_, i) => {
        const piece = stages[stageFor(i + 1, count) - 1];
        const inner = i > 0 && i < count - 1;
        return piece ? (
          <div
            key={piece}
            className={cn("process-stage", inner && "max-sm:hidden")}
          >
            <ArtTrigger>
              <RenderedArt piece={piece} sizes={sizesFor(count)} />
            </ArtTrigger>
            <span className="process-number label-mono text-caption" dir="ltr">
              {twoDigits(i + 1)}
            </span>
          </div>
        ) : null;
      })}
    </div>
  );
}
