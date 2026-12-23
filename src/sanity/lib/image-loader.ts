"use client";

import { sanityImageAt } from "./image-width";

// The one `next/image` loader (spec 0007, AC-1), set as `images.loaderFile`.
// It runs on the server and in the browser, and only picks a smaller width
// from the srcset list (image-width.ts holds the rule).
export default function sanityImageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  return sanityImageAt(src, width);
}
