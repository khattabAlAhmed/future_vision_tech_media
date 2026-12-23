"use client";

import { artPieces } from "@/components/brand/art/registry";
import { Glyph } from "@/components/brand/glyph";
import type { GlyphName } from "@/components/brand/marks/shapes";
import { ar } from "@/lib/i18n/dictionaries/ar";
import { en } from "@/lib/i18n/dictionaries/en";
import type { Locale } from "@/lib/i18n/editions";

const words = { ar: ar.art, en: en.art };

// The site draws all its art on the server. This page shows every piece
// four times, so the server's drawing would travel twice (as HTML, and
// again as the page's React data) and hold the page up for seconds. Here
// the pieces are client components: the HTML is the same, and only their
// names travel beside it.

/** One registered piece; the strip has one drawing per direction. */
export function PiecePreview({
  piece,
  locale,
  dir = "ltr",
  crop = false,
}: {
  piece: string;
  locale: Locale;
  dir?: "ltr" | "rtl";
  crop?: boolean;
}) {
  const found = artPieces.filter((item) => item.name === piece);
  const shown = found[dir === "rtl" ? found.length - 1 : 0];
  return shown?.render(words[locale], crop ? { crop } : undefined) ?? null;
}

/** One mark at its three sizes. */
export function MarkPreview({ name }: { name: GlyphName }) {
  return (
    <>
      <Glyph name={name} size="sm" />
      <Glyph name={name} size="md" />
      <Glyph name={name} size="lg" />
    </>
  );
}
