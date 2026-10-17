import type { Metadata } from "next";
import { Suspense } from "react";

import { getEdition } from "@/lib/i18n/current";
import { editionKeys } from "@/lib/i18n/editions";
import { getSiteUrl } from "@/lib/site-url";

import { DraftModeTools } from "../draft-mode-tools";
import "../globals.css";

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

  return (
    <html lang={locale} dir={dir}>
      <body>
        {children}
        <Suspense>
          <DraftModeTools />
        </Suspense>
      </body>
    </html>
  );
}
