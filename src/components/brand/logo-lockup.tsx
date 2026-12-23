import type { ReactNode } from "react";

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
  className,
  markClassName,
  mark,
}: {
  brand: string;
  variant?: LogoLockupVariant;
  className?: string;
  markClassName?: string;
  /** Shown in place of the drawn logo (horizontal only): the shell's copy. */
  mark?: ReactNode;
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
  const trade = full.slice(name.length).replace(/^\s*\|\s*/, "");
  if (variant === "stacked") {
    return (
      <span
        data-lockup="stacked"
        className={cn(
          "inline-flex flex-col items-center gap-4 text-center font-display text-ink",
          className,
        )}
      >
        {/* The V's tip and eye sit left of its box's middle (the right wing
            is longer), so half of that is given back to look centred. The V
            never mirrors, so this is the same way in both directions. */}
        <LogoMark
          className={cn("h-24 w-auto translate-x-[3.5%]", markClassName)}
        />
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
      {mark ?? (
        <LogoMark className={cn("h-9 w-auto shrink-0", markClassName)} />
      )}
      {trade ? (
        // On a narrow line the name breaks before its trade line, never
        // inside either, and the bar between them goes. The bar hangs off
        // the trade line's start, over a space of its own width that the
        // name keeps for it. When the trade line starts a new line, the bar
        // falls outside this box and is clipped.
        <span className="overflow-x-clip">
          <span className="inline-block after:invisible after:whitespace-pre after:content-['_|_']">
            {name}
          </span>
          <span className="relative inline-block">
            <span className="absolute end-full top-0 whitespace-pre"> | </span>
            {trade}
          </span>
        </span>
      ) : (
        <span>{full}</span>
      )}
    </span>
  );
}
