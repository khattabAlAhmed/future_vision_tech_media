import { Fragment, type CSSProperties } from "react";

import { glassColors, glassNames, type GlassName } from "./glass";
import { cssOf, nameOn } from "./color";
import type { Identity } from "./glass";
import { glassPicture } from "./pictures";

// Small parts that more than one section uses.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
): CSSProperties => vars;

/** The three colours of the glass and the name's, for everything drawn in CSS. */
export const identityVars = ({ a, b, c }: Identity) =>
  withVars({
    "--bi-a": cssOf(glassColors[a]),
    "--bi-b": cssOf(glassColors[b]),
    "--bi-c": cssOf(glassColors[c]),
    "--bi-on": cssOf(nameOn(glassColors[a])),
  });

const { avif, webp, cells } = glassPicture;
/** The picture of the pieces: AVIF, or WebP where that cannot be read. */
export const pieceVars = withVars({
  "--bi-pieces": `image-set(url("${avif.src}") type("image/avif"), url("${webp.src}") type("image/webp"))`,
});

/** One piece of glass, out of the picture that holds all of them. */
export const Piece = ({ glass }: { glass: GlassName }) => (
  <i
    className="bi-piece"
    style={withVars({
      "--at": `${(glassNames.indexOf(glass) / (cells - 1)) * 100}%`,
    })}
  />
);

const arabic = /[\u0600-\u06ff]/;
const foreign = /(\d[\d:.,/-]*\d|\d|[A-Za-z]+)/;

/** Numbers and Latin names keep their own direction inside Arabic. */
export function Mixed({ text }: { text: string }) {
  if (!arabic.test(text)) return text;
  return text
    .split(foreign)
    .map((part, i) =>
      i % 2 ? <bdi key={i}>{part}</bdi> : <Fragment key={i}>{part}</Fragment>,
    );
}
