// Uploaded image ids carry the size: `image-<hash>-<width>x<height>-<ext>`.
// Read by the Studio rules and by `sanityImageSrc`, so neither needs a fetch.
const imageRefPattern = /^image-[A-Za-z0-9]+-(\d+)x(\d+)-[a-z0-9]+$/;

/** Width and height read from an image asset `_ref`, or null when it has none. */
export function imageRefSize(
  ref: unknown,
): { width: number; height: number } | null {
  if (typeof ref !== "string") return null;
  const match = imageRefPattern.exec(ref);
  if (!match) return null;
  return { width: Number(match[1]), height: Number(match[2]) };
}
