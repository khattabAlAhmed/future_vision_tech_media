import type { CSSProperties } from "react";

import type { Locale } from "@/lib/i18n/editions";

import type { Picture } from "../shared/pictures";

// Small parts that more than one section of the page uses.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
  style?: CSSProperties,
): CSSProperties => ({ ...style, ...vars });

/** A share of 1 as a number of percent, without a long tail. */
export const percent = (share: number): number =>
  Number((share * 100).toFixed(3));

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

/** The words of a sentence with a number in the place of {n}. */
export const fill = (text: string, n: number): string =>
  text.replace("{n}", String(n));

/** A CSS background: AVIF, or WebP where that cannot be read. */
export const background = ({ avif, webp }: Picture): string =>
  `image-set(url("${avif.src}") type("image/avif"), url("${webp.src}") type("image/webp"))`;
