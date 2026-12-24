import type { ReactNode } from "react";

import { FacetMark } from "@/components/brand/frames/facet-mark";
import { cn, type TypeLevel } from "@/lib/cn";

type HeadingSize = Exclude<TypeLevel, "body-lg" | "body" | "small" | "caption">;

export interface HeadingProps {
  level: 1 | 2 | 3 | 4 | 5 | 6;
  /** The look, separate from the level. Defaults to the level's own size. */
  size?: HeadingSize;
  /** A short label above the heading, in the door's highlight color. */
  eyebrow?: string;
  id?: string;
  className?: string;
  children: ReactNode;
}

const defaultSize: Record<HeadingProps["level"], HeadingSize> = {
  1: "heading-1",
  2: "heading-2",
  3: "heading-3",
  4: "heading-4",
  5: "heading-4",
  6: "heading-4",
};

// Display levels and the two biggest headings use Alexandria; the rest Plex.
const sizeClass: Record<HeadingSize, string> = {
  "display-1": "font-display text-display-1",
  "display-2": "font-display text-display-2",
  "heading-1": "font-display text-heading-1",
  "heading-2": "font-display text-heading-2",
  "heading-3": "font-sans text-heading-3",
  "heading-4": "font-sans text-heading-4",
};

/** A short label with a small solid facet beside it. */
export function Eyebrow({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return (
    <p
      className={cn(
        "flex items-center gap-3 text-caption text-highlight latin:tracking-[0.08em] latin:uppercase",
        className,
      )}
    >
      <FacetMark className="h-auto w-5 shrink-0 text-(--highlight-rule) rtl:-scale-x-100" />
      {children}
    </p>
  );
}

export function Heading({
  level,
  size,
  eyebrow,
  id,
  className,
  children,
}: HeadingProps) {
  const Tag = `h${level}` as const;
  const heading = (
    <Tag
      id={id}
      className={cn(
        // A word wider than the screen (big type at 200% zoom) breaks
        // instead of scrolling the page sideways.
        "text-balance wrap-anywhere text-ink",
        sizeClass[size ?? defaultSize[level]],
        !eyebrow && className,
      )}
    >
      {children}
    </Tag>
  );

  if (!eyebrow) return heading;
  return (
    <hgroup className={cn("flex flex-col gap-4", className)}>
      <Eyebrow>{eyebrow}</Eyebrow>
      {heading}
    </hgroup>
  );
}
