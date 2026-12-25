import type { Metadata } from "next";
import { stegaClean } from "next-sanity";

import { JsonLd } from "@/components/seo/json-ld";
import { mainPageFor, type MainPage } from "@/components/services/main-pages";
import { BuiltService } from "@/components/worlds/built/built-service";
import { SeenService } from "@/components/worlds/seen/seen-service";
import { toWorldServicePage } from "@/components/worlds/world-data";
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
import { graph, servicePageNodes } from "@/lib/seo/json-ld";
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
    shareKind: service.side ?? undefined,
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
  // FAQPage only when the page shows a FAQ (spec 0019.1, AC-D12).
  const faq = service.faq.flatMap((item) =>
    item.question?.trim() && item.answerText?.trim()
      ? [{ question: item.question, answer: item.answerText }]
      : [],
  );
  return (
    <JsonLd
      data={graph(
        ...servicePageNodes(
          {
            name: service.title,
            description: service.summary ?? "",
            path: servicePath(service.slug),
            side: service.side,
            markets: marketsFor(service.market ?? "all", "service"),
            updatedAt: service._updatedAt,
            faq,
          },
          edition,
          getSiteUrl().origin,
          dictionaryFor(locale),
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
// the published and the draft branch render the same markup. The template
// is picked only by the published side and page (spec 0019.1, AC-D16, and
// spec 0023, AC-2).
function ServiceBody({
  service,
  side,
  MainPage,
  contact,
  brandShort,
  edition,
  locale,
}: {
  service: ServiceView;
  side: "built" | "seen";
  /** Null for the shared page of the side. */
  MainPage: MainPage | null;
  contact: Contact;
  brandShort: string | null;
  edition: Edition;
  locale: Locale;
}) {
  const page = toWorldServicePage(service);
  if (MainPage) {
    return (
      <MainPage
        service={page}
        contact={contact}
        brandShort={brandShort}
        edition={edition}
        locale={locale}
      />
    );
  }
  return side === "seen" ? (
    <SeenService
      service={page}
      contact={contact}
      edition={edition}
      locale={locale}
    />
  ) : (
    <BuiltService
      service={page}
      contact={contact}
      edition={edition}
      locale={locale}
    />
  );
}

// The draft branch of DraftSwap: only rendered in draft mode, so its
// cookies() read never runs for visitors or the prerender. When the
// perspective resolves to published it reuses the published read.
async function DraftServiceBody({
  slug,
  side,
  MainPage,
  published,
  contact,
  brandShort,
}: {
  slug: string;
  side: "built" | "seen";
  MainPage: MainPage | null;
  published: Service;
  contact: Contact;
  brandShort: string | null;
}) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readDraftService(locale, market, slug, options);
  return (
    <ServiceBody
      service={draft ?? published}
      side={side}
      MainPage={MainPage}
      contact={contact}
      brandShort={brandShort}
      edition={edition}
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
  const brandShort = settings?.brandShort ?? null;
  // The world and the page come from the published side and page, outside
  // DraftSwap (specs 0019 and 0023).
  const side = service.side === "seen" ? "seen" : "built";
  const MainPage = mainPageFor(service.page, side);

  return (
    <>
      <ServiceJsonLd service={service} edition={edition} locale={locale} />
      <main
        id="main"
        tabIndex={-1}
        data-world={side}
        className="focus:outline-none"
      >
        <DraftSwap
          published={
            <ServiceBody
              service={service}
              side={side}
              MainPage={MainPage}
              contact={contact}
              brandShort={brandShort}
              edition={edition}
              locale={locale}
            />
          }
          draft={
            <DraftServiceBody
              slug={slug}
              side={side}
              MainPage={MainPage}
              published={service}
              contact={contact}
              brandShort={brandShort}
            />
          }
        />
      </main>
    </>
  );
}
