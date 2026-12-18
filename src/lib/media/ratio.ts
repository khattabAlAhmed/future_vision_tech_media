// The media ratios (spec 0007). `MediaFrame` sizes its box and
// `sanityImageSrc` crops the image from this one map, so the crop always
// matches the box and nothing shifts.
export const ratioValue = {
  "16/9": 16 / 9,
  "4/3": 4 / 3,
  "1/1": 1,
  "3/4": 3 / 4,
  /** The cinema frame of the Seen world (spec 0019.1, AC-D9, AC-D14). */
  "2.39/1": 2.39,
} as const;

export type MediaRatio = keyof typeof ratioValue;
