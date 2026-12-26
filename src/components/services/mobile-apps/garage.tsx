import { garagePictures } from "./pictures";

/** The garage is 1.3 times as wide as it is high (stage.css). */
const sizes = "(width < 47.5rem) 112vw, 95vh";

/**
 * One picture of the service center, in two sizes. Lazy, although it is on
 * the first screen: the browser then never loads the one that is not shown,
 * and only it knows the visitor's theme.
 */
export function GaragePicture({ name }: { name: keyof typeof garagePictures }) {
  const { small, large } = garagePictures[name];
  const files = (type: "avif" | "webp") =>
    [small, large]
      .map((picture) => `${picture[type].src} ${picture[type].width}w`)
      .join(", ");
  return (
    <picture className={`ma-garage-${name}`}>
      <source type="image/avif" srcSet={files("avif")} sizes={sizes} />
      <img
        src={large.webp.src}
        srcSet={files("webp")}
        sizes={sizes}
        width={large.webp.width}
        height={large.webp.height}
        alt=""
        draggable={false}
        loading="lazy"
        decoding="async"
      />
    </picture>
  );
}
