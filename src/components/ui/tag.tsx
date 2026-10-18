import { cva } from "class-variance-authority";
import type { ReactNode } from "react";

import { cn } from "@/lib/cn";

import { FacetLayer } from "./facet-layer";

const tagStyles = cva(
  "facet facet-sm inline-flex min-h-7 items-center px-3 py-1 text-caption",
  {
    variants: {
      tone: {
        neutral: "text-ink [--facet-border:var(--line)]",
        built: "text-highlight [--facet-border:var(--highlight)]",
        // Accent fill with dark text; on light an ink edge, since the fill
        // alone is under 3:1 against the light surface.
        seen: "text-on-accent [--facet-border:var(--accent-edge)] [--facet-fill:var(--accent)]",
      },
    },
    defaultVariants: { tone: "neutral" },
  },
);

export interface TagProps {
  tone?: "neutral" | "built" | "seen";
  className?: string;
  children: ReactNode;
}

/** A short label: a service area, a sector, the Built or Seen door. */
export function Tag({ tone, className, children }: TagProps) {
  return (
    <span className={cn(tagStyles({ tone }), className)}>
      <FacetLayer />
      {children}
    </span>
  );
}
