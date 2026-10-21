import type { Metadata } from "next";
import { stegaClean } from "next-sanity";

import { RichText } from "@/components/content/rich-text";
import { QuoteBlock } from "@/components/service/quote-block";
import { ServiceHero } from "@/components/service/service-hero";
import { JsonLd } from "@/components/seo/json-ld";
import { Container } from "@/components/ui/container";
import { Section } from "@/components/ui/section";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import {
  editions,
  isEdition,
  type Edition,
  type Locale,
  type Market,
} from "@/lib/i18n/editions";
import { editionPath, marketsFor } from "@/lib/i18n/paths";
import { breadcrumbNode, graph, serviceNode } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { redirectOrNotFound } from "@/lib/seo/redirects";
import { getSiteUrl } from "@/lib/site-url";
import { slugParams } from "@/lib/static-params";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { fetchSanity } from "@/sanity/lib/fetch";
import {
  getDynamicFetchOptions,
  type DynamicFetchOptions,
} from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { serviceSlugsQuery, servicePageQuery } from "@/sanity/lib/queries";
import { getSiteSettings } from "@/sanity/lib/site-settings";
import type { ServicePageQueryResult } from "@/sanity/types";

// A slug that was not prerendered waits for the full page instead of the
// App Shell, so the gate below answers a real 404 or 308 on the first visit
// (spec 0008, AC-2, proved in build step 1). That gate reads `params` outside
// <Suspense> on purpose, so a navigation here is allowed to block.
export const ensureStatic = "navigation";
export const instant = false;

/** Every `_type` the page reads (spec 0008, AC-4). */
const serviceTags = [
  "service",
  "work",
  "client",
  "faq",
  "testimonial",
  "siteSettings",
];

type Service = NonNullable<ServicePageQueryResult>;

const servicePath = (slug: string) => `/services/${slug}`;

/**
 * The published service, or null. `generateMetadata`, the gate and the
 * structured data make this same call, so they share one cache entry.
 */
async function readService(
  locale: Locale,
  market: Market,
  slug: string,
): Promise<ServicePageQueryResult> {
  const service = await fetchSanity({
    query: servicePageQuery,
    params: { ...listParams(locale, market, "published"), slug },
    tags: serviceTags,
    perspective: "published",
    stega: false,
  });
  return stegaClean(service);
}

// Every published visible service whose market fits the edition, or the
// `_none` sentinel (spec 0008, AC-3). Later services render on first visit.
export async function generateStaticParams({
  params,
}: {
  params: { edition: string };
}) {
  if (!isEdition(params.edition)) return slugParams([]);
  const slugs = await fetchSanity({
    query: serviceSlugsQuery,
    params: { market: editions[params.edition].market },
    tags: ["service"],
    perspective: "published",
    stega: false,
  });
  return slugParams(stegaClean(slugs));
}

export async function generateMetadata({
  params,
}: PageProps<"/[edition]/services/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale, market } = await getEdition();
  const service = await readService(locale, market, slug);
  // A missing service 404s in the page; no metadata work.
  if (!service) return {};
  return pageMetadata({
    path: servicePath(slug),
    markets: marketsFor(service.market ?? "all", "service"),
    seo: service.seo,
  });
}

// Published content only, outside DraftSwap, so it is in the
// prerendered HTML (spec 0008, AC-14). No price, offer, rating or review.
function ServiceJsonLd({
  service,
  edition,
  locale,
}: {
  service: Service;
  edition: Edition;
  locale: Locale;
}) {
  if (!service.title || !service.side || !service.slug) return null;
  const origin = getSiteUrl().origin;
  const dictionary = dictionaryFor(locale);
  const path = servicePath(service.slug);
  return (
    <JsonLd
      data={graph(
        serviceNode(
          {
            name: service.title,
            description: service.summary ?? "",
            path,
            side: service.side,
            markets: marketsFor(service.market ?? "all", "service"),
          },
          edition,
          origin,
          dictionary,
        ),
        breadcrumbNode(
          [{ name: service.title, path }],
          edition,
          origin,
          dictionary,
        ),
      )}
    />
  );
}

/** The editor's draft (stega encoded), read only in DraftSwap's draft branch. */
function readDraftService(
  locale: Locale,
  market: Market,
  slug: string,
  options: DynamicFetchOptions,
) {
  return fetchSanity({
    query: servicePageQuery,
    params: { ...listParams(locale, market, options.perspective), slug },
    tags: serviceTags,
    ...options,
  });
}

type ServiceView =
  Service | NonNullable<Awaited<ReturnType<typeof readDraftService>>>;

type Contact = { whatsapp?: string | null; email?: string | null };

// Pure body (spec 0010, R-3): takes its data, does no draft aware reads, so
// the published and the draft branch render the same markup.
function ServiceBody({
  service,
  contact,
  locale,
}: {
  service: ServiceView;
  contact: Contact;
  locale: Locale;
}) {
  const { ui } = dictionaryFor(locale);
  // Draft reads carry stega characters; a value the CSS matches must not.
  const side = stegaClean(service.side) ?? "built";
  const title = service.title ?? "";

  return (
    <>
      <ServiceHero
        title={title}
        summary={service.summary}
        side={side}
        coverImage={service.coverImage}
      />
      {service.body?.length ? (
        <Section tone="light" door={side}>
          <Container width="prose">
            <RichText value={service.body} />
          </Container>
        </Section>
      ) : null}
      <QuoteBlock
        title={title}
        side={side}
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={ui.service.cta}
      />
    </>
  );
}

// The draft branch of DraftSwap: only rendered in draft mode, so its
// cookies() read never runs for visitors or the prerender. When the
// perspective resolves to published it reuses the published read.
async function DraftServiceBody({
  slug,
  published,
  contact,
}: {
  slug: string;
  published: Service;
  contact: Contact;
}) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readDraftService(locale, market, slug, options);
  return (
    <ServiceBody
      service={draft ?? published}
      contact={contact}
      locale={locale}
    />
  );
}

// The gate runs here, before DraftSwap and with no <Suspense>, so a missing, hidden or out of
// market service is a real 404, or a 307/308 when a redirect matches (spec
// 0008, AC-2). The header and footer come from the edition layout.
export default async function Page({
  params,
}: PageProps<"/[edition]/services/[slug]">) {
  const { slug } = await params;
  const { edition, locale, market } = await getEdition();
  const service = await readService(locale, market, slug);
  if (!service) {
    return redirectOrNotFound(editionPath(edition, servicePath(slug)));
  }
  // The quote block always uses published settings, in draft mode too.
  const settings = await getSiteSettings(locale, market);
  const contact = { whatsapp: settings?.whatsapp, email: settings?.email };

  return (
    <>
      <ServiceJsonLd service={service} edition={edition} locale={locale} />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <ServiceBody service={service} contact={contact} locale={locale} />
          }
          draft={
            <DraftServiceBody
              slug={slug}
              published={service}
              contact={contact}
            />
          }
        />
      </main>
    </>
  );
}
