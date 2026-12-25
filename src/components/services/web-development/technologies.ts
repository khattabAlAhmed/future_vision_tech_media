/**
 * What this site is really made with, as the brass plate names it (spec 0023.1,
 * AC-W12), in its order: the first four are the wide row.
 */
export const technologies = [
  "Next.js",
  "React",
  "TypeScript",
  "Sanity",
  "PostgreSQL",
  "WebGL",
  "WCAG 2.2 AA",
] as const;
export type Technology = (typeof technologies)[number];
