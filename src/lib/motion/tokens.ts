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
} as const;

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
