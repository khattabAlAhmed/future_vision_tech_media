import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// The brand token names (spec 0004), so tailwind-merge knows `text-ink` is a
// color and `text-body` a size, and never drops one for the other.
export const colorTokens = [
  "surface",
  "surface-raised",
  "ink",
  "ink-muted",
  "line",
  "line-subtle",
  "link",
  "focus",
  "accent",
  "on-accent",
  "highlight",
  "danger",
] as const;

export const typeLevels = [
  "display-1",
  "display-2",
  "heading-1",
  "heading-2",
  "heading-3",
  "heading-4",
  "body-lg",
  "body",
  "small",
  "caption",
] as const;

export type TypeLevel = (typeof typeLevels)[number];

const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      color: [...colorTokens],
      text: [...typeLevels],
      font: ["display", "sans", "mono"],
      spacing: ["gutter", "section"],
      container: ["site"],
    },
  },
});

/** Joins class values and lets the last conflicting Tailwind class win. */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}
