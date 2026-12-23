// A smaller file of the same Sanity image. Shared by the `next/image` loader
// (a client module, so the server cannot call it) and `SanityImage`'s short
// `srcset`, so both always ask the CDN for the same thing.
//
// A Sanity URL arrives already cropped by `sanityImageSrc` at its largest
// size (`w` and `h` both set). This only picks a smaller width, never above
// that `w`, and scales `h` by the same factor so the crop stays the same. Any
// other source is returned as it is.

const sanityImagePrefix = "https://cdn.sanity.io/images/";
// Local development without a Sanity project (scripts/offline-sanity.mjs).
const offlineImagePrefix = process.env.NEXT_PUBLIC_SANITY_API_HOST
  ? `${process.env.NEXT_PUBLIC_SANITY_API_HOST}/images/`
  : null;

export function sanityImageAt(src: string, width: number): string {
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
