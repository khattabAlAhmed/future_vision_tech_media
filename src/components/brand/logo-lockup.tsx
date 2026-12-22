import { cn } from "@/lib/cn";
import { compactBrand } from "@/lib/nav/nav";

import { LogoMark } from "./logo-mark";

export type LogoLockupVariant = "horizontal" | "stacked" | "mark";

/**
 * The logo with its name (spec 0020.4, AC-Y6): `horizontal` sets the mark
 * beside the short name form, `stacked` sets it over the name and the trade
 * line, `mark` is the logo alone. `brand` is the page language's
 * `brandShort` from site settings ("Future Vision | Tech & Media"), so the
 * name is never typed here. The row follows the reading direction; the V
 * never mirrors. Pure and server rendered.
 */
export function LogoLockup({
  brand,
  variant = "horizontal",
  collapse = false,
  className,
  markClassName,
}: {
  brand: string;
  variant?: LogoLockupVariant;
  /** Horizontal only: below `sm`, show the name without its trade line. */
  collapse?: boolean;
  className?: string;
  markClassName?: string;
}) {
  const full = brand.trim();
  if (variant === "mark") {
    return (
      <LogoMark
        title={full}
        className={cn("h-9 w-auto shrink-0", className, markClassName)}
      />
    );
  }

  const name = compactBrand(full);
  if (variant === "stacked") {
    const trade = full.slice(name.length).replace(/^\s*\|\s*/, "");
    return (
      <span
        data-lockup="stacked"
        className={cn(
          "inline-flex flex-col items-center gap-4 text-center font-display text-ink",
          className,
        )}
      >
        <LogoMark className={cn("h-24 w-auto", markClassName)} />
        <span className="flex flex-col">
          <span className="text-heading-2 font-bold">{name}</span>
          {trade ? (
            <>
              {/* Keeps the whole name form for copy and screen readers. */}
              <span className="sr-only"> | </span>
              <span className="text-body-lg text-ink-muted">{trade}</span>
            </>
          ) : null}
        </span>
      </span>
    );
  }

  return (
    <span
      data-lockup="horizontal"
      className={cn(
        "inline-flex items-center gap-3 font-display text-heading-4 font-bold text-ink",
        className,
      )}
    >
      <LogoMark className={cn("h-9 w-auto shrink-0", markClassName)} />
      {collapse ? (
        <span aria-hidden="true" className="sm:hidden">
          {name}
        </span>
      ) : null}
      <span className={collapse ? "max-sm:sr-only" : undefined}>{full}</span>
    </span>
  );
}
