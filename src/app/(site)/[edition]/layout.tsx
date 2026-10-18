import type { Metadata } from "next";
import {
  Alexandria,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
} from "next/font/google";
import { Suspense } from "react";

import { SkipLink } from "@/components/ui/skip-link";
import { UiProvider } from "@/components/ui/ui-provider";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys } from "@/lib/i18n/editions";
import { numberLocales } from "@/lib/i18n/format";
import { getSiteUrl } from "@/lib/site-url";

import { DraftModeTools } from "../draft-mode-tools";
import "../globals.css";

// Self hosted by next/font, so the browser never calls Google (spec 0004,
// AC-5). Only the display face is preloaded: next/font preloads per file,
// not per edition, so the two text faces load from CSS when the page uses
// them, and a size matched fallback holds their place.
const alexandria = Alexandria({
  subsets: ["arabic", "latin"],
  weight: "variable",
  display: "swap",
  variable: "--font-alexandria",
});

const plexArabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
  // Hand tuned "Plex Arabic Fallback" in globals.css instead.
  adjustFontFallback: false,
  variable: "--font-plex-ar",
});

const plexLatin = IBM_Plex_Sans({
  subsets: ["latin"],
  weight: "variable",
  display: "swap",
  preload: false,
  variable: "--font-plex-latin",
});

const fontVariables = [alexandria, plexArabic, plexLatin]
  .map((font) => font.variable)
  .join(" ");

export async function generateStaticParams() {
  return editionKeys.map((edition) => ({ edition }));
}

// Per page titles and descriptions are feature 7. This sets the base every
// page's canonical and hreflang URLs resolve against.
export async function generateMetadata(): Promise<Metadata> {
  const { ogLocale } = await getEdition();
  return {
    metadataBase: getSiteUrl(),
    title: "Future Vision | Tech & Media",
    openGraph: { locale: ogLocale },
  };
}

// The site's root layout: the only place that can set <html lang dir>. The
// edition is checked here, outside any Suspense, so an unknown one is a real 404.
export default async function EditionLayout({
  children,
}: LayoutProps<"/[edition]">) {
  const { locale, dir } = await getEdition();
  const { ui } = dictionaryFor(locale);

  return (
    <html lang={locale} dir={dir} className={fontVariables}>
      <body>
        <SkipLink />
        <UiProvider
          locale={numberLocales[locale]}
          text={{ close: ui.close, required: ui.required, menu: ui.menu }}
        >
          {children}
        </UiProvider>
        <Suspense>
          <DraftModeTools />
        </Suspense>
      </body>
    </html>
  );
}
