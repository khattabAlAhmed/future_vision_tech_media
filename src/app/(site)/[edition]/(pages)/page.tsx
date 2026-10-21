import type { Metadata } from "next";

import { AmbientVideo } from "@/components/media/ambient-video";
import { Reveal } from "@/components/motion/reveal";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { StatRow } from "@/components/ui/stat-row";
import { Text } from "@/components/ui/text";
import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { graph, organizationNode, websiteNode } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { buildStats } from "@/lib/stats";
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

type Settings = Awaited<ReturnType<typeof getSiteSettings>>;

// Pure body (spec 0010, R-3): takes the settings, does no draft aware reads,
// so the published and the draft branch render the same markup.
function HomeBody({
  settings,
  locale,
}: {
  settings: Settings;
  locale: Locale;
}) {
  const dictionary = dictionaryFor(locale);
  const numbers = buildStats(settings?.stats);
  const title = settings?.headline ?? settings?.brandShort;

  return (
    <div className="flex flex-col gap-16 md:gap-24">
      <div className="flex max-w-5xl flex-col gap-8">
        {title ? (
          <Heading level={1} size="display-1">
            {title}
          </Heading>
        ) : null}
        {settings?.supportingLine ? (
          <Text
            size="body-lg"
            tone="muted"
            className="max-w-(--container-prose)"
          >
            {settings.supportingLine}
          </Text>
        ) : null}
      </div>
      {numbers ? (
        <div className="flex flex-col gap-8">
          <Reveal>
            <Text size="small" tone="muted">
              {dictionary.proofLine(numbers)}
            </Text>
          </Reveal>
          <Reveal>
            <StatRow stats={numbers} locale={locale} />
          </Reveal>
        </div>
      ) : null}
      <AmbientVideo
        clip={settings?.heroClip}
        ratio="16/9"
        sizes="(min-width: 88rem) 82rem, 100vw"
        lcp
        facet
        locale={locale}
      />
    </div>
  );
}

// The draft branch of DraftSwap: only rendered in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftHomeBody({ published }: { published: Settings }) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await fetchSanity({
          query: siteSettingsQuery,
          params: { locale, market },
          tags: ["siteSettings"],
          ...options,
        });
  return <HomeBody settings={draft ?? published} locale={locale} />;
}

// Scaffold placeholder reading site settings. The home page is feature 16.
// Published first (spec 0010): no <Suspense> around the body.
export default async function Page() {
  const { locale, market } = await getEdition();
  const settings = await getSiteSettings(locale, market);
  return (
    <>
      <HomeJsonLd />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Section door="built" className="flex min-h-[80dvh] items-center">
          <Container>
            <DraftSwap
              published={<HomeBody settings={settings} locale={locale} />}
              draft={<DraftHomeBody published={settings} />}
            />
          </Container>
        </Section>
      </main>
    </>
  );
}
