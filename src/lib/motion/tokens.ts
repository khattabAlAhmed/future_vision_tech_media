// Motion values, defined once (spec 0005, AC-13). globals.css mirrors each
// one as a CSS variable (the Motion tokens table); tokens.test.ts fails if
// the two differ. Durations are milliseconds; GSAP calls divide by 1000.

export const motionTokens = {
  duration: {
    fast: 200,
    page: 320,
    reveal: 700,
    headline: 900,
  },
  ease: {
    out: "cubic-bezier(0.22, 1, 0.36, 1)",
    inOut: "cubic-bezier(0.65, 0, 0.35, 1)",
  },
  stagger: 60,
  travel: {
    reveal: 24,
    page: 16,
  },
  lenis: {
    lerp: 0.1,
  },
  // The two door feels (spec 0019, AC-2): Built is quick and exact, Seen
  // slow and cinematic. Mirrored as --door-* under [data-door] in globals.css.
  door: {
    built: {
      duration: { base: 320, draw: 1400 },
      ease: "cubic-bezier(0.7, 0, 0.3, 1)",
      stagger: 40,
    },
    seen: {
      duration: { base: 900, draw: 2400 },
      ease: "cubic-bezier(0.22, 1, 0.36, 1)",
      stagger: 120,
    },
  },
} as const;

export type Door = keyof typeof motionTokens.door;

/** The --door-* CSS variables of one door, as globals.css declares them. */
export function doorCssVariables(door: Door): Record<string, string> {
  const set = motionTokens.door[door];
  return {
    "--door-duration-base": `${set.duration.base}ms`,
    "--door-duration-draw": `${set.duration.draw}ms`,
    "--door-ease": set.ease,
    "--door-stagger": `${set.stagger}ms`,
  };
}

/** The CSS variable for each token that has one (lenis is code only). */
export const motionCssVariables = {
  "--motion-duration-fast": `${motionTokens.duration.fast}ms`,
  "--motion-duration-page": `${motionTokens.duration.page}ms`,
  "--motion-duration-reveal": `${motionTokens.duration.reveal}ms`,
  "--motion-duration-headline": `${motionTokens.duration.headline}ms`,
  "--motion-ease-out": motionTokens.ease.out,
  "--motion-ease-in-out": motionTokens.ease.inOut,
  "--motion-stagger": `${motionTokens.stagger}ms`,
  "--motion-travel-reveal": `${motionTokens.travel.reveal}px`,
  "--motion-travel-page": `${motionTokens.travel.page}px`,
} as const;

/** The four numbers of a `cubic-bezier()` easing, for GSAP's CustomEase. */
export function bezierPoints(ease: string): string {
  const match = /^cubic-bezier\(([^)]*)\)$/.exec(ease.replace(/\s/g, ""));
  if (!match?.[1]) throw new Error(`Not a cubic-bezier easing: ${ease}`);
  return match[1];
}
