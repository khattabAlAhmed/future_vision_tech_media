import type { Picture } from "./pictures";

/** One of the page's own pictures: AVIF, or WebP where that cannot be read. */
export function PictureFiles({
  picture,
  alt,
  when = "later",
}: {
  picture: Picture;
  alt: string;
  /** Before all else, with the page, or when it is scrolled near. */
  when?: "first" | "now" | "later";
}) {
  const { avif, webp } = picture;
  return (
    <picture>
      <source type="image/avif" srcSet={avif.src} />
      <img
        src={webp.src}
        width={webp.width}
        height={webp.height}
        alt={alt}
        draggable={false}
        fetchPriority={when === "first" ? "high" : undefined}
        loading={when === "later" ? "lazy" : "eager"}
        decoding={when === "first" ? undefined : "async"}
      />
    </picture>
  );
}
