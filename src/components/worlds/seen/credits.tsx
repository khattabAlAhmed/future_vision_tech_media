import { twoDigits } from "../indexes";
import type { WorldStep } from "../types";

/**
 * Steps or deliverables shown like closing credits (spec 0019.1, AC-D10,
 * AC-D15): the role ("01 · STORY") on the end aligned side in the Seen
 * label face, the text beside it. The role takes `highlight`, so it is the
 * accent on dark and ink on light, never accent text on paper.
 */
export function Credits({ items }: { items: readonly WorldStep[] }) {
  if (items.length === 0) return null;
  return (
    <dl className="mx-auto flex max-w-3xl flex-col gap-6">
      {items.map((item, position) => (
        <div key={item.key} className="grid gap-2 sm:grid-cols-2 sm:gap-8">
          <dt className="text-caption font-semibold text-highlight tabular-nums sm:text-end latin:tracking-[0.12em] latin:uppercase">
            {`${twoDigits(position + 1)} · ${item.title}`}
          </dt>
          <dd className="text-small text-ink-muted">{item.text}</dd>
        </div>
      ))}
    </dl>
  );
}
