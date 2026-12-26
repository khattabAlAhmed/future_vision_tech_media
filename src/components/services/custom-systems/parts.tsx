import type { CSSProperties } from "react";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { Locale } from "@/lib/i18n/editions";
import { formatNumber } from "@/lib/i18n/format";

import type { Picture } from "../shared/pictures";
import { wheelsOf } from "./entries";
import { tallWindow } from "./geometry";

// Small parts that more than one section of the page uses.

/** A style with the page's own CSS properties in it. */
export const withVars = (
  vars: Readonly<Record<`--${string}`, string | number>>,
  style?: CSSProperties,
): CSSProperties => ({ ...style, ...vars });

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

/** The words of a sentence with names in the places of {part} and the like. */
export const fill = (text: string, names: Readonly<Record<string, string>>) =>
  text.replace(/\{(\w+)\}/g, (_, name: string) => names[name] ?? "");

/** A picture with another one for the tall machine. A visit loads one. */
export function TwoPictures({
  wide,
  tall,
  className,
  when = "now",
}: {
  wide: Picture;
  tall: Picture;
  className?: string;
  when?: "first" | "now";
}) {
  const { width, height } = tall.webp;
  return (
    <picture className={className}>
      <source
        media={tallWindow}
        type="image/avif"
        srcSet={tall.avif.src}
        width={width}
        height={height}
      />
      <source
        media={tallWindow}
        srcSet={tall.webp.src}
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
        fetchPriority={when === "first" ? "high" : undefined}
        decoding={when === "first" ? undefined : "async"}
      />
    </picture>
  );
}

const digits = [..."01234567890"];

/** A counter of wheels. run-engine.ts turns them forward. */
export function Drum({
  value,
  least,
  locale,
}: {
  value: number;
  least?: number;
  locale: Locale;
}) {
  const wheels = wheelsOf(value, least);
  return (
    <>
      <VisuallyHidden>{formatNumber(locale, value)}</VisuallyHidden>
      <span className="cs-drum" aria-hidden="true">
        {wheels.map((digit, i) => (
          // Counted from the ones, so a new wheel comes in at the front.
          <i key={wheels.length - i}>
            <b style={withVars({ "--d": digit })}>
              {digits.map((face, at) => (
                <u key={at}>{face}</u>
              ))}
            </b>
          </i>
        ))}
      </span>
    </>
  );
}

const strokes = ["dark", "side", "body", "light"] as const;

/** A round brass tube along a path that stretches with its section. */
export function Tube({ path, kind }: { path: string; kind: "wide" | "tall" }) {
  return (
    <svg
      className="cs-tube"
      data-kind={kind}
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {strokes.map((stroke) => (
        <path key={stroke} data-stroke={stroke} d={path} />
      ))}
    </svg>
  );
}
