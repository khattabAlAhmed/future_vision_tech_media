import { notFound } from "next/navigation";
import { locale as getLocale } from "next/root-params";
import { Suspense } from "react";

import { fetchSanity } from "@/sanity/lib/fetch";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { siteSettingsQuery } from "@/sanity/lib/queries";

import { isLocale, type Locale } from "../locales";

interface ProofNumbers {
  projects: number;
  years: number;
  clients: number;
}

// Labels live in code; only the numbers are managed content. Latin digits
// until feature 5 decides digit display.
const proofLine: Record<Locale, (n: ProofNumbers) => string> = {
  // Label first, so the Arabic noun never has to agree with the number.
  ar: (n) =>
    `المشاريع: +${n.projects} · سنوات الخبرة: ${n.years} · العملاء: ${n.clients}`,
  en: (n) =>
    `${n.projects}+ projects · ${n.years} years · ${n.clients} clients`,
};

async function Placeholder() {
  const locale = await getLocale();
  if (!isLocale(locale)) notFound();
  const options = await getDynamicFetchOptions();

  const settings = await fetchSanity({
    query: siteSettingsQuery,
    // Market routing is feature 4; until then every page is the default version.
    params: { locale, market: "ye" },
    tags: ["siteSettings"],
    ...options,
  });

  const stats = settings?.stats;
  const numbers =
    stats?.projects != null &&
    stats.yearsExperience != null &&
    stats.clients != null
      ? {
          projects: stats.projects,
          years: stats.yearsExperience,
          clients: stats.clients,
        }
      : null;

  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      {settings?.brandShort ? (
        <h1 className="text-4xl font-bold">{settings.brandShort}</h1>
      ) : null}
      {settings?.headline ? (
        <p className="text-xl">{settings.headline}</p>
      ) : null}
      {numbers ? <p className="text-lg">{proofLine[locale](numbers)}</p> : null}
    </main>
  );
}

// Scaffold placeholder reading site settings. The home page is feature 16.
export default function Page() {
  return (
    <Suspense>
      <Placeholder />
    </Suspense>
  );
}
