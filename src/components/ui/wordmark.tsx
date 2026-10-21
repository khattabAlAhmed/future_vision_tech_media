import { cn } from "@/lib/cn";

/**
 * The brand name as text until the logo redraw. Pure (spec 0010, R-3): the
 * caller passes the published or draft `brandShort` from its own read.
 * Renders nothing when it is empty after trimming.
 */
export function Wordmark({
  brand,
  className,
}: {
  brand: string | null | undefined;
  className?: string;
}) {
  const name = brand?.trim();
  if (!name) return null;

  return (
    <span
      className={cn(
        "font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      {name}
    </span>
  );
}
