import { cn } from "@/lib/cn";

/**
 * A 1px rule that steps up at 30 degrees, like an edge of the V. Drawn in
 * three parts so the angle never stretches with the width; mirrors in RTL.
 */
export function FacetDivider({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "flex h-3 w-full items-stretch text-line-subtle rtl:-scale-x-100",
        className,
      )}
    >
      <span className="w-1/4 self-end border-b border-current" />
      <svg
        viewBox="0 0 21 12"
        width="21"
        height="12"
        className="shrink-0 overflow-visible"
        focusable="false"
      >
        <line
          x1="0"
          y1="11.5"
          x2="20.78"
          y2="0.5"
          stroke="currentColor"
          strokeWidth="1"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="flex-1 self-start border-t border-current" />
    </div>
  );
}
