import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { ProcessStrip } from "@/components/brand/diagrams/process-strip";
import { cn } from "@/lib/cn";

import { stepColumns, twoDigits } from "../indexes";
import type { WorldStep } from "../types";

const columns = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * The door steps along a ruler, numbered 01 to 0n (spec 0019.1, AC-D4),
 * under the process strip (spec 0020.2, AC-S5).
 */
export function BuiltSteps({
  steps,
  rtl = false,
}: {
  steps: readonly WorldStep[];
  rtl?: boolean;
}) {
  if (steps.length === 0) return null;
  return (
    <div className="flex flex-col gap-10">
      <ArtTrigger>
        <ProcessStrip titles={steps.map((step) => step.title)} rtl={rtl} />
      </ArtTrigger>
      <ol
        className={cn(
          "grid gap-x-8 gap-y-10 sm:grid-cols-2",
          columns[stepColumns(steps.length)],
        )}
      >
        {steps.map((step, position) => (
          <li key={step.key} className="flex flex-col gap-3">
            <span aria-hidden="true" className="ruler-strip" />
            <span className="label-mono text-caption text-(--drawing-label)">
              {twoDigits(position + 1)}
            </span>
            <h3 className="text-heading-4 font-semibold text-ink">
              {step.title}
            </h3>
            <p className="text-small text-ink-muted">{step.text}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
