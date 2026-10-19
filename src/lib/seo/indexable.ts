// Only the Production site can be indexed (spec 0006, AC-4). Vercel sets
// VERCEL_ENV when the build runs, so a Preview build stays unindexable even
// if promoted: deploy Production from git only. Read on call, never at import.
export function isIndexable(): boolean {
  return process.env.VERCEL_ENV === "production";
}

/** The robots value every page carries outside Production. */
export const noindexRobots = { index: false, follow: false } as const;
