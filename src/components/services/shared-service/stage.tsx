import Link from "next/link";
import { stegaClean } from "next-sanity";

import { RenderedArt } from "@/components/brand/art/rendered-art";
import { SanityImage } from "@/components/media/sanity-image";
import { Button } from "@/components/ui/button";
import type { WorldServicePage } from "@/components/worlds/service-parts";
import { isServiceGlyph } from "@/lib/brand/glyph-names";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";

import { quoteHref } from "../shared/answers-order";
import type { Box } from "../shared/pictures";
import type { ServicePageProps } from "../types";
import {
  filmFolder,
  restWidths,
  stageFilms,
  type StageFilm,
  type StageTheme,
} from "./films";
import { StageLive } from "./gate";
import type { StageWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 34;

/** How wide the picture shows, by side. stage.css sets the sizes. */
const pictureSizes: Record<Side, string> = {
  built: "(max-width: 760px) 100vw, 60vw",
  seen: "(max-width: 760px) 100vw, 68vw",
};

/** A rendered piece fills most of its picture; a photo is all of its own. */
const pieceBox: Box = [0.06, 0.06, 0.88, 0.91];
const photoBox: Box = [0.02, 0.02, 0.96, 0.96];

/**
 * The film's finished piece in one theme. The page holds one for each theme
 * the piece has; the theme in use shows its own, and the other has no box, so
 * its lazy image is never asked for (AC-I17). A phone gets the smaller file.
 */
function FinishedPiece({
  glyph,
  theme,
  isOnly,
  side,
  alt,
}: {
  glyph: string;
  theme: StageTheme;
  isOnly: boolean;
  side: Side;
  alt: string;
}) {
  const file = (name: string) => `${filmFolder(glyph)}/${theme}/${name}`;
  const { wide, phone } = restWidths;
  const set = (type: string) =>
    `${file(`rest-s.${type}`)} ${phone}w, ${file(`rest.${type}`)} ${wide}w`;
  return (
    <picture className={isOnly ? undefined : `rendered-art-${theme}`}>
      {(["avif", "webp"] as const).map((type) => (
        <source
          key={type}
          media="(max-width: 760px)"
          type={`image/${type}`}
          srcSet={file(`rest-s.${type}`)}
        />
      ))}
      <source
        type="image/avif"
        srcSet={set("avif")}
        sizes={pictureSizes[side]}
      />
      <img
        src={file("rest.webp")}
        srcSet={set("webp")}
        sizes={pictureSizes[side]}
        width={wide}
        height={(wide * 3) / 4}
        alt={alt}
        draggable={false}
        fetchPriority="high"
        loading={isOnly ? undefined : "lazy"}
      />
    </picture>
  );
}

/** The finished object (AC-I9): its film's, its picture, the cover, the emblem. */
function finishedObject(
  service: WorldServicePage,
  film: StageFilm | undefined,
  locale: Locale,
) {
  const { side, glyph, coverImage } = service;
  const hasPiece = isServiceGlyph(glyph);
  if (film && glyph)
    return {
      box: film.box,
      picture: film.themes.map((theme) => (
        <FinishedPiece
          key={theme}
          glyph={glyph}
          theme={theme}
          isOnly={film.themes.length === 1}
          side={side}
          alt={film.alt[locale]}
        />
      )),
    };
  if (!hasPiece && coverImage)
    return {
      box: photoBox,
      picture: (
        <div className="web-cut sv-photo">
          <SanityImage
            image={coverImage}
            ratio="4/3"
            sizes={pictureSizes[side]}
            lcp
          />
        </div>
      ),
    };
  return {
    box: pieceBox,
    picture: (
      <RenderedArt
        piece={hasPiece ? glyph : `${side}-emblem`}
        sizes={pictureSizes[side]}
        lcp
      />
    ),
  };
}

/**
 * The page's first screen: the real title, summary and quote button beside the
 * service's own object, and the steps of the work under it.
 */
export function Stage({
  service,
  contact,
  edition,
  locale,
  words,
}: ServicePageProps & { words: StageWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const { side, title, summary, glyph } = service;
  const film = isServiceGlyph(glyph) ? stageFilms[glyph] : undefined;
  const { box, picture } = finishedObject(service, film, locale);
  const isLong = stegaClean(title).length > shortTitle;
  return (
    <StageLive
      side={side}
      film={
        film && glyph
          ? {
              folder: filmFolder(glyph),
              width: film.width,
              height: film.height,
              rests: film.rests,
              run: film.run,
              themes: film.themes,
            }
          : null
      }
      box={box}
      steps={service.process}
      words={words}
      picture={picture}
    >
      <nav aria-label={pathName[locale]} className="sv-path">
        <ol>
          <li>
            <Link href={editionPath(edition, "")}>{shell.home}</Link>
          </li>
          <li>
            <Link href={editionPath(edition, `/${side}`)}>
              {shell.door[side].name}
            </Link>
          </li>
        </ol>
      </nav>
      <h1 id="service-title" data-long={isLong || undefined}>
        {title}
      </h1>
      {summary ? <p className="sv-lead">{summary}</p> : null}
      <Button href={quoteHref(contact, edition)} size="lg">
        {words.quote}
      </Button>
    </StageLive>
  );
}
