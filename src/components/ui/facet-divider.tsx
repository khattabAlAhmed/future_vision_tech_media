import {
  FacetMark,
  MARK,
  MARK_PEAK,
} from "@/components/brand/frames/facet-mark";
import { cn } from "@/lib/cn";

/**
 * A 1px rule that steps up over a small solid facet (spec 0021.2, AC-I9).
 * Drawn in three parts so the angle never stretches with the width; mirrors
 * in RTL, so it always steps up along the reading direction.
 */
export function FacetDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-4 w-full items-stretch text-(--highlight-rule) rtl:-scale-x-100",
        className,
      )}
    >
      <span className="w-1/4 self-end border-b border-line-subtle" />
      <FacetMark className="shrink-0" />
      {/* The upper rule starts at the facet's peak, over its far face. */}
      <span
        className="flex-1 self-start border-t border-line-subtle"
        style={{ marginInlineStart: `${MARK_PEAK - MARK.width}px` }}
      />
    </div>
  );
}
