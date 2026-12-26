import type { Sample } from "./sample";
import { benchFacts, seasonOf, type SampleTheme } from "./sample-parts";
import type { Picture } from "../shared/pictures";
import { samplePictures } from "./pictures";

/** The roastery's sign: an eight pointed star. */
export function RoasteryMark() {
  return (
    <svg className="ww-mark" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 1l2.6 6.7L21.5 5l-2.7 6.9L24 12l-5.2 2.1L21.5 19l-6.9-2.7L12 23l-2.6-6.7L2.5 19l2.7-4.9L0 12l5.2-2.1L2.5 5l6.9 2.7z" />
    </svg>
  );
}

const seasons = [seasonOf("day"), seasonOf("ramadan")] as const;

/**
 * The words of the roastery's page, in one language. No heading, link or
 * landmark: it is a picture of a site (see bench-live.tsx).
 */
export function SampleSite({ site }: Pick<Sample, "site">) {
  return (
    <div className="ww-page">
      <div className="ww-bar">
        <RoasteryMark />
        <b className="ww-name">{site.name}</b>
        <span className="ww-nav">
          {site.nav.map((item) => (
            <span key={item}>{`${item} `}</span>
          ))}
        </span>
        <span className="ww-burger" />
      </div>
      <div className="ww-hero">
        <div className="ww-hero-words">
          {seasons.map((season) => (
            <div key={season} data-season={season}>
              <p className="ww-title">{site.seasons[season].title}</p>
              <p className="ww-lead">{site.seasons[season].text}</p>
              <span className="ww-order">{site.seasons[season].action}</span>
            </div>
          ))}
        </div>
      </div>
      <dl className="ww-strip">
        {benchFacts.map((fact) => (
          <div key={fact}>
            <dt>{site.facts[fact].name}</dt>
            <dd>{site.facts[fact].text}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

const files = (small: Picture, large: Picture, type: "avif" | "webp") =>
  `${small[type].src} ${small[type].width}w, ${large[type].src} ${large[type].width}w`;

/**
 * One theme's picture. Phones always get the small file, however sharp their
 * screen. Only the first theme may wait for the scroll: the others are asked
 * for by a button, and shown when they are ready.
 */
export function SamplePicture({ theme }: { theme: SampleTheme }) {
  const { small, large } = samplePictures[theme];
  const phone = "(max-width: 759px)";
  const width = "640px";
  return (
    <picture>
      <source media={phone} type="image/avif" srcSet={small.avif.src} />
      <source media={phone} type="image/webp" srcSet={small.webp.src} />
      <source
        type="image/avif"
        sizes={width}
        srcSet={files(small, large, "avif")}
      />
      <img
        alt=""
        loading={theme === "day" ? "lazy" : "eager"}
        decoding="async"
        width={small.webp.width}
        height={small.webp.height}
        sizes={width}
        srcSet={files(small, large, "webp")}
        src={small.webp.src}
      />
    </picture>
  );
}

/** The same table on the sheet beside the answer, never wider than 360px. */
export function LeafPicture() {
  const { avif, webp } = samplePictures.day.small;
  return (
    <picture>
      <source type="image/avif" srcSet={avif.src} />
      <img
        alt=""
        loading="lazy"
        decoding="async"
        width={webp.width}
        height={webp.height}
        src={webp.src}
      />
    </picture>
  );
}
