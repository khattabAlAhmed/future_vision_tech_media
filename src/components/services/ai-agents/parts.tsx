import { Fragment, type CSSProperties } from "react";

import type { Box, Picture } from "../shared/pictures";

// Small parts that the desk, the switchboard and the lamps use.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
): CSSProperties => vars;

const percent = (share: number) => `${Number((share * 100).toFixed(2))}%`;

/** How far a picture's free part is from each of its sides, for the CSS. */
export const insetsOf = ([left, top, right, bottom]: Box) =>
  withVars({
    "--aa-left": percent(left),
    "--aa-top": percent(top),
    "--aa-right": percent(1 - right),
    "--aa-bottom": percent(1 - bottom),
  });

/** A picture that CSS draws: AVIF, or WebP where that cannot be read. */
export const imageSet = ({ avif, webp }: Picture) =>
  `image-set(url("${avif.src}") type("image/avif"), url("${webp.src}") type("image/webp"))`;

const arabic = /[\u0600-\u06ff]/;
const foreign = /(\d+|[A-Za-z]+(?: [A-Za-z]+)*)/;

/** Numbers and Latin names keep their own direction inside Arabic. */
export function Mixed({ text }: { text: string }) {
  if (!arabic.test(text)) return text;
  return text
    .split(foreign)
    .map((part, i) =>
      i % 2 ? <bdi key={i}>{part}</bdi> : <Fragment key={i}>{part}</Fragment>,
    );
}

/**
 * Keeps room for the longest of some texts, so nothing under them moves when
 * another one is shown. CSS writes them, unseen.
 */
export const RoomFor = ({ texts }: { texts: readonly string[] }) =>
  texts.map((text) => <i key={text} aria-hidden="true" data-text={text} />);
