import { frontPicture, shadowPicture, type Picture } from "./pictures";

// The V from the front, as every place on the page shows it.

function Files({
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

/** The one large picture of the first screen. */
export const FirstFront = ({ alt }: { alt: string }) => (
  <Files picture={frontPicture} alt={alt} when="first" />
);

/** The same file again, in a copy of the page: it says nothing new. */
export const FrontCopy = () => <Files picture={frontPicture} alt="" />;

export const Shadow = () => <Files picture={shadowPicture} alt="" when="now" />;
