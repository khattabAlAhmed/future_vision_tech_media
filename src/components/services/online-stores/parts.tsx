import type { CSSProperties } from "react";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { Locale, Market } from "@/lib/i18n/editions";
import { formatNumber } from "@/lib/i18n/format";

import { PictureFiles } from "../shared/picture-files";
import type { Piece as PieceFile } from "./pictures";
import type { ShopWords } from "./words";

// Small parts that both sides of the counter, the balance and the steps use.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
): CSSProperties => vars;

const short = (value: number) => Number(value.toFixed(4));

/** A price with its currency, short for the eye and whole for the ear. */
export function Money({
  value,
  market,
  locale,
  words,
}: {
  value: number;
  market: Market;
  locale: Locale;
  words: Pick<ShopWords, "money" | "moneyName">;
}) {
  return (
    <>
      <bdi data-money={market}>{formatNumber(locale, value)}</bdi>{" "}
      <span aria-hidden="true">{words.money[market]}</span>
      <VisuallyHidden>{words.moneyName[market]}</VisuallyHidden>
    </>
  );
}

/** A sentence of the words with its number in the place of {n}. */
export function Fill({ text, n }: { text: string; n: number }) {
  const [before, after] = text.split("{n}");
  return (
    <>
      {before}
      <bdi>{n}</bdi>
      {after}
    </>
  );
}

/**
 * One cut out thing, sized by its solid part, so it stands exactly on whatever
 * it is put on. The place it is in sets --ph, its height.
 */
export function Piece({
  piece: { box, ...picture },
  className,
  vars,
  when = "now",
  ...data
}: {
  piece: PieceFile;
  className?: string;
  vars?: Readonly<Record<`--${string}`, string | number>>;
  when?: "now" | "later";
  "data-weight"?: string;
  "data-top"?: boolean;
  "data-off"?: boolean;
}) {
  const [start, top, end, bottom] = box;
  const high = bottom - top;
  return (
    <i
      {...data}
      className={className ? `os-pc ${className}` : "os-pc"}
      style={withVars({
        "--ar": short((end - start) / high),
        "--is": short(1 / high),
        "--il": short(-start / high),
        "--it": short(-top / high),
        ...vars,
      })}
    >
      <PictureFiles picture={picture} alt="" when={when} />
    </i>
  );
}
