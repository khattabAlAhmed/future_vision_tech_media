import type { ComponentProps, CSSProperties, ReactNode } from "react";

import type { Locale } from "@/lib/i18n/editions";

import type { Picture } from "../shared/pictures";
import { stillPictures, type View } from "./pictures";
import { kinds, type Kind, type Post } from "./plan";
import { phoneScreen } from "./screen";
import type { PlanWords } from "./words";

// Small parts that more than one section of the page uses.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
  style?: CSSProperties,
): CSSProperties => ({ ...style, ...vars });

/** A share of 1 as a number of percent, without a long tail. */
export const percent = (share: number): string =>
  `${Number((share * 100).toFixed(2))}%`;

/** A sentence with a value in the place of each name in braces. */
export const fill = (
  text: string,
  values: Readonly<Record<string, string | number>>,
): string => text.replace(/\{(\w+)\}/g, (_, name) => String(values[name]));

/** Latin words, clock times and numbers. */
const foreign = /([A-Za-z]+|\d[\d:.,/-]*\d|\d)/;

/** Numbers and Latin names keep their own direction inside Arabic. */
export function Iso({ text, locale }: { text: string; locale: Locale }) {
  if (locale !== "ar") return text;
  // The pieces that the pattern caught are the odd ones.
  return text
    .split(foreign)
    .map((piece, i) => (i % 2 ? <bdi key={i}>{piece}</bdi> : piece));
}

/** A CSS background: AVIF, or WebP where that cannot be read. */
export const background = ({ avif, webp }: Picture): string =>
  `image-set(url("${avif.src}") type("image/avif"), url("${webp.src}") type("image/webp"))`;

/** The half moon of a window in the light of a kind of post. */
export const Pane = ({ kind }: { kind: Kind }) => (
  <i className="sm-pane" style={withVars({ "--sm-n": kinds.indexOf(kind) })} />
);

/** One picture for a wide screen and another for a phone. */
export function ViewPicture({
  picture: { wide, phone },
  isFirst,
}: {
  picture: Readonly<Record<View, Picture>>;
  /** Asked for before all else. */
  isFirst?: boolean;
}) {
  const { width, height } = phone.webp;
  return (
    <picture>
      <source
        media={phoneScreen}
        type="image/avif"
        srcSet={phone.avif.src}
        width={width}
        height={height}
      />
      <source
        media={phoneScreen}
        srcSet={phone.webp.src}
        width={width}
        height={height}
      />
      <source type="image/avif" srcSet={wide.avif.src} />
      <img
        src={wide.webp.src}
        width={wide.webp.width}
        height={wide.webp.height}
        alt=""
        draggable={false}
        fetchPriority={isFirst ? "high" : undefined}
        loading={isFirst ? undefined : "lazy"}
      />
    </picture>
  );
}

/** The house: its still picture, the canvas for its light, and its windows inside. */
export function HouseScene({
  still,
  isFirst,
  children,
  front,
  ...rest
}: ComponentProps<"div"> & {
  still: keyof typeof stillPictures;
  isFirst?: boolean;
  /** What stands before the house. */
  front?: ReactNode;
}) {
  return (
    <div {...rest} className="sm-scene">
      <div className="sm-cam">
        <div className="sm-sheet sm-still">
          <ViewPicture picture={stillPictures[still]} isFirst={isFirst} />
        </div>
        <canvas aria-hidden="true" />
        {children}
      </div>
      {front}
    </div>
  );
}

/** A post in words, beside its window and in the lists for a page without code. */
export function PostFacts({
  post: { day, kind, format, hour },
  sentence,
  words,
  locale,
}: {
  post: Post;
  sentence: string;
  words: PlanWords;
  locale: Locale;
}) {
  const half = hour < 12 ? words.am : words.pm;
  return (
    <>
      <p className="sm-day">
        <Iso text={fill(words.day, { n: day })} locale={locale} />
      </p>
      <p className="sm-what">
        <Pane kind={kind} />
        <b>{words.kinds[kind]}</b> <span>{words.formats[format]}</span>
      </p>
      <p className="sm-shop">{words.shop}</p>
      <p className="sm-line">
        <Iso text={sentence} locale={locale} />
      </p>
      <p className="sm-when">
        {words.time}{" "}
        <b>
          <Iso text={`${hour % 12 || 12} ${half}`} locale={locale} />
        </b>
      </p>
    </>
  );
}
