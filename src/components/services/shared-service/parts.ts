import type { CSSProperties } from "react";

// Small helpers that more than one part of the page uses.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
): CSSProperties => vars;

/** A sentence with a value in the place of each name in braces. */
export const fill = (
  text: string,
  values: Readonly<Record<string, string | number>>,
): string => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));
