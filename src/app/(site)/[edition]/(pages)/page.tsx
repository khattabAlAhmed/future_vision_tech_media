import type { Metadata } from "next";

import { HomeBody, type HomeData } from "@/components/home/home-body";
import { readHomeBlocks } from "@/components/home/home-data";
import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { graph, organizationNode, websiteNode } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/site-url";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { fetchSanity } from "@/sanity/lib/fetch";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { organizationQuery, siteSettingsQuery } from "@/sanity/lib/queries";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The page SEO contract (spec 0006): the headline is the page title, with
// the Saudi override on /sa and /sa-en. Published content only.
export async function generateMetadata(): Promise<Metadata> {
  const { locale, market } = await getEdition();
  const settings = await getSiteSettings(locale, market);
  return pageMetadata({
    path: "",
    seo: {
      title: settings?.headline ?? null,
      description: settings?.defaultSeo?.description ?? null,
      image: settings?.defaultSeo?.image ?? null,
    },
  });
}

// The company facts, in the prerendered HTML: published and cached, read
// outside DraftSwap (spec 0006, AC-8).
async function HomeJsonLd() {
  const { edition, locale } = await getEdition();
  const facts = await fetchSanity({
    query: organizationQuery,
    params: { locale },
    tags: ["siteSettings"],
    perspective: "published",
    stega: false,
  });
  if (!facts) return null;
  const origin = getSiteUrl().origin;
  const dictionary = dictionaryFor(locale);
  return (
    <JsonLd
      data={graph(
        organizationNode(facts, edition, origin, dictionary),
        websiteNode(facts, edition, origin),
      )}
    />
  );
}

// The draft branch of DraftSwap: only rendered in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftHome({ published }: { published: HomeData }) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  if (options.perspective === "published") {
    return <HomeBody data={published} edition={edition} locale={locale} />;
  }
  const [settings, blocks] = await Promise.all([
    fetchSanity({
      query: siteSettingsQuery,
      params: { locale, market },
      tags: ["siteSettings"],
      ...options,
    }),
    readHomeBlocks(locale, market, options),
  ]);
  return (
    <HomeBody
      data={{ settings, ...blocks }}
      edition={edition}
      locale={locale}
    />
  );
}

// The home page (spec 0015). Published first (spec 0010): no <Suspense>
// around the body.
export default async function Page() {
  const { edition, locale, market } = await getEdition();
  const [settings, blocks] = await Promise.all([
    getSiteSettings(locale, market),
    readHomeBlocks(locale, market),
  ]);
  const data: HomeData = { settings, ...blocks };
  return (
    <>
      <HomeJsonLd />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={<HomeBody data={data} edition={edition} locale={locale} />}
          draft={<DraftHome published={data} />}
        />
      </main>
    </>
  );
}
