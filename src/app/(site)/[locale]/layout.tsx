import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";
import { Suspense } from "react";

import { DraftModeTools } from "../draft-mode-tools";
import { directions, isLocale, locales } from "../locales";
import "../globals.css";

export async function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export const metadata: Metadata = {
  title: "Future Vision | Tech & Media",
};

// The site's root layout: the only place that can set <html lang dir>.
export default async function LocaleLayout({
  children,
}: LayoutProps<"/[locale]">) {
  const locale = await getLocale();
  if (!isLocale(locale)) notFound();

  return (
    <html lang={locale} dir={directions[locale]}>
      <body>
        {children}
        <Suspense>
          <DraftModeTools />
        </Suspense>
      </body>
    </html>
  );
}
