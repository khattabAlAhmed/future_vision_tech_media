import type { Metadata, Viewport } from "next";
import {
  Alexandria,
  IBM_Plex_Mono,
  IBM_Plex_Sans,
  IBM_Plex_Sans_Arabic,
} from "next/font/google";
import { Suspense } from "react";

import { MotionRuntime } from "@/components/motion/motion-runtime";
import { PageTransition } from "@/components/motion/page-transition";
import { getNavServices } from "@/components/shell/shell-data";
import { doorFacetMasks, slugDoorsOf } from "@/lib/motion/door-crossing";
import { SiteFooter } from "@/components/shell/site-footer";
import { SiteHeader } from "@/components/shell/site-header";
import { SkipLink } from "@/components/ui/skip-link";
import { UiProvider } from "@/components/ui/ui-provider";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionKeys } from "@/lib/i18n/editions";
import { numberLocales } from "@/lib/i18n/format";
import { motionHeadScript } from "@/lib/motion/head-script";
import { isIndexable, noindexRobots } from "@/lib/seo/indexable";
import { getSiteUrl } from "@/lib/site-url";
import { themeColors, themeHeadScript } from "@/lib/theme/theme";
import { getSiteSettings } from "@/sanity/lib/site-settings";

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
  // The automatic fallback (Arial, no unicode-range) would draw Arabic text
  // before Plex Sans Arabic: "Plex Latin Fallback" in globals.css instead.
  adjustFontFallback: false,
  variable: "--font-plex-latin",
});

// Built's label voice (spec 0019, AC-3): one Latin file at 500, never
// preloaded. Only `.label-mono` inside a Built page uses it, so every other
// page keeps the 5 file budget and never fetches it.
const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: "500",
  display: "swap",
  preload: false,
  // As above: the automatic fallback would draw every Arabic label, always,
  // because this font has no Arabic letters of its own.
  adjustFontFallback: false,
  variable: "--font-plex-mono",
});

const fontVariables = [alexandria, plexArabic, plexLatin, plexMono]
  .map((font) => font.variable)
  .join(" ");

// The browser chrome follows the theme: dark here, and the head script (or
// the toggle) swaps it for the light color (spec 0011).
export const viewport: Viewport = {
  themeColor: themeColors.dark,
  colorScheme: "dark light",
};

export async function generateStaticParams() {
  return editionKeys.map((edition) => ({ edition }));
}

// The base every page builds on: absolute URLs resolve against metadataBase,
// and pages outside the SEO contract get the brand suffix from the template.
// Indexable pages set an absolute title through pageMetadata() (spec 0006,
// AC-3). Outside Production every page is noindex, even one that skips the
// contract (AC-4). Published settings only, never drafts.
export async function generateMetadata(): Promise<Metadata> {
  const { locale, market, ogLocale } = await getEdition();
  const settings = await getSiteSettings(locale, market);
  const brandShort = settings?.brandShort;
  return {
    metadataBase: getSiteUrl(),
    ...(brandShort
      ? { title: { default: brandShort, template: `%s | ${brandShort}` } }
      : {}),
    openGraph: { locale: ogLocale },
    ...(isIndexable() ? {} : { robots: noindexRobots }),
  };
}

// The site's root layout: the only place that can set <html lang dir>. The
// edition is checked here, outside any Suspense, so an unknown one is a real 404.
export default async function EditionLayout({
  children,
}: LayoutProps<"/[edition]">) {
  const { locale, market, dir } = await getEdition();
  const { ui } = dictionaryFor(locale);
  // The door of every service page, for the door crossings (spec 0019, AC-5).
  // The same cached read as the header's; a failed read means no crossings.
  const services = await getNavServices(locale, market);
  const slugDoors = services ? slugDoorsOf(services) : {};

  // The head scripts set data-motion (spec 0005, AC-1) and data-theme (spec
  // 0011) before the first paint; React never renders either, so
  // suppressHydrationWarning on <html>.
  return (
    <html
      lang={locale}
      dir={dir}
      className={fontVariables}
      style={doorFacetMasks()}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: motionHeadScript }} />
        <script dangerouslySetInnerHTML={{ __html: themeHeadScript }} />
      </head>
      <body>
        <SkipLink />
        <UiProvider
          locale={numberLocales[locale]}
          text={{
            close: ui.close,
            required: ui.required,
            menu: ui.menu,
            errorPage: ui.errorPage,
          }}
        >
          <SiteHeader />
          <PageTransition slugDoors={slugDoors}>{children}</PageTransition>
          <SiteFooter />
          <MotionRuntime />
        </UiProvider>
        <Suspense>
          <DraftModeTools />
        </Suspense>
      </body>
    </html>
  );
}
