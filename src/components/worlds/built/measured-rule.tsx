import { cn } from "@/lib/cn";

/**
 * The measured line under a Built title: end ticks, a line and a short
 * label in the middle (spec 0019.1, AC-D1).
 */
export function MeasuredRule({
  label,
  className,
}: {
  label?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 text-caption text-(--drawing-label)",
        className,
      )}
    >
      <span aria-hidden="true" className="h-3 w-px bg-(--drawing-line)" />
      <span aria-hidden="true" className="h-px flex-1 bg-(--drawing-line)" />
      {label ? <span className="label-mono shrink-0">{label}</span> : null}
      <span aria-hidden="true" className="h-px flex-1 bg-(--drawing-line)" />
      <span aria-hidden="true" className="h-3 w-px bg-(--drawing-line)" />
    </div>
  );
}
