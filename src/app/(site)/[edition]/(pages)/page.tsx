import type { Metadata } from "next";
import { Suspense } from "react";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { MarketSwitch } from "@/components/i18n/market-switch";
import { alternatesFor } from "@/lib/i18n/alternates";
import { getEdition } from "@/lib/i18n/current";
import { getDictionary } from "@/lib/i18n/dictionary";
import { fetchSanity } from "@/sanity/lib/fetch";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { siteSettingsQuery } from "@/sanity/lib/queries";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await alternatesFor("") };
}

async function Placeholder() {
  const { locale, market } = await getEdition();
  const dictionary = await getDictionary();
  const options = await getDynamicFetchOptions();

  const settings = await fetchSanity({
    query: siteSettingsQuery,
    params: { locale, market },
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
    <>
      {settings?.brandShort ? (
        <h1 className="text-4xl font-bold">{settings.brandShort}</h1>
      ) : null}
      {settings?.headline ? (
        <p className="text-xl">{settings.headline}</p>
      ) : null}
      {numbers ? (
        <p className="text-lg">{dictionary.proofLine(numbers)}</p>
      ) : null}
    </>
  );
}

// Scaffold placeholder reading site settings. The home page is feature 16;
// the switches move into the header with feature 10.
export default function Page() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-3xl flex-col justify-center gap-4 px-6">
      <div className="flex flex-wrap items-center gap-6">
        <LanguageSwitch className="underline" />
        <MarketSwitch />
      </div>
      <Suspense>
        <Placeholder />
      </Suspense>
    </main>
  );
}
