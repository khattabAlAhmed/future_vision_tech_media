"use client";

// The one `next/image` loader (spec 0007, AC-1), set as `images.loaderFile`.
// It runs on the server and in the browser, so it imports nothing.
//
// A Sanity URL arrives already cropped by `sanityImageSrc` at its largest
// size (`w` and `h` both set). The loader only picks a smaller width from the
// srcset list, never above that `w`, and scales `h` by the same factor so the
// crop stays the same. Any other source is returned as it is.

const sanityImagePrefix = "https://cdn.sanity.io/images/";
// Local development without a Sanity project (scripts/offline-sanity.mjs).
const offlineImagePrefix = process.env.NEXT_PUBLIC_SANITY_API_HOST
  ? `${process.env.NEXT_PUBLIC_SANITY_API_HOST}/images/`
  : null;

export default function sanityImageLoader({
  src,
  width,
}: {
  src: string;
  width: number;
  quality?: number;
}): string {
  const isSanity =
    src.startsWith(sanityImagePrefix) ||
    (offlineImagePrefix !== null && src.startsWith(offlineImagePrefix));
  if (!isSanity) return src;

  const url = new URL(src);
  const baseWidth = Number(url.searchParams.get("w"));
  const baseHeight = Number(url.searchParams.get("h"));
  if (!(baseWidth > 0) || !(baseHeight > 0)) return src;

  const newWidth = Math.min(width, baseWidth);
  url.searchParams.set("w", String(newWidth));
  url.searchParams.set(
    "h",
    String(Math.round((newWidth * baseHeight) / baseWidth)),
  );
  url.searchParams.set("q", "75");
  url.searchParams.set("auto", "format");
  return url.toString();
}
