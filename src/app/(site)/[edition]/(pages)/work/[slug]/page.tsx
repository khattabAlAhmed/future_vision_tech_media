import type { Metadata } from "next";
import { stegaClean } from "next-sanity";

import { JsonLd } from "@/components/seo/json-ld";
import { CaseStudy, type CaseStudyData } from "@/components/work/case-study";
import type { WorkPageQueryResult } from "@/sanity/types";
import { workPath } from "@/components/work/work-card";
import { readDraftWork, readWork } from "@/components/work/work-data";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { isEdition, type Edition, type Locale } from "@/lib/i18n/editions";
import { editionPath, marketsFor } from "@/lib/i18n/paths";
import { breadcrumbNode, creativeWorkNode, graph } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { redirectOrNotFound } from "@/lib/seo/redirects";
import { getSiteUrl } from "@/lib/site-url";
import { slugParams } from "@/lib/static-params";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { fetchSanity } from "@/sanity/lib/fetch";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { workSlugsQuery } from "@/sanity/lib/queries";
import { getSiteSettings } from "@/sanity/lib/site-settings";
import { urlFor } from "@/sanity/lib/image";

// A slug that was not prerendered waits for the full page, so the gate
// below answers a real 404 or 308 on the first visit (as spec 0008).
export const ensureStatic = "navigation";
export const instant = false;

// Every published visible case study, on every edition (work has no market
// filter), or the `_none` sentinel.
export async function generateStaticParams({
  params,
}: {
  params: { edition: string };
}) {
  if (!isEdition(params.edition)) return slugParams([]);
  const slugs = await fetchSanity({
    query: workSlugsQuery,
    tags: ["work"],
    perspective: "published",
    stega: false,
  });
  return slugParams(stegaClean(slugs));
}

export async function generateMetadata({
  params,
}: PageProps<"/[edition]/work/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const { locale, market } = await getEdition();
  const work = await readWork(locale, market, slug);
  if (!work) return {};
  return pageMetadata({
    path: workPath(slug),
    markets: marketsFor(work.market ?? "all", "work"),
    seo: work.seo,
  });
}

// Published content only, outside DraftSwap, so it is in the prerendered
// HTML. No offer, price, rating or review (spec 0013, AC-4).
function CaseStudyJsonLd({
  work,
  edition,
  locale,
}: {
  work: NonNullable<WorkPageQueryResult>;
  edition: Edition;
  locale: Locale;
}) {
  if (!work.title || !work.slug) return null;
  const origin = getSiteUrl().origin;
  const dictionary = dictionaryFor(locale);
  const path = workPath(work.slug);
  const image = work.coverImage?.image?.asset
    ? urlFor(work.coverImage.image).width(1600).url()
    : undefined;
  return (
    <JsonLd
      data={graph(
        creativeWorkNode(
          {
            name: work.title,
            description: work.summary ?? "",
            path,
            image,
            year: work.year ?? undefined,
            services: (work.services ?? []).flatMap((service) =>
              service.slug && service.title
                ? [{ name: service.title, path: `/services/${service.slug}` }]
                : [],
            ),
          },
          edition,
          origin,
        ),
        breadcrumbNode(
          [
            { name: dictionary.ui.work.title, path: "/work" },
            { name: work.title, path },
          ],
          edition,
          origin,
          dictionary,
        ),
      )}
    />
  );
}

type Contact = { whatsapp?: string | null; email?: string | null };

async function DraftCaseStudy({
  slug,
  published,
  contact,
}: {
  slug: string;
  published: CaseStudyData;
  contact: Contact;
}) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readDraftWork(locale, market, slug, options);
  return (
    <CaseStudy
      work={draft ?? published}
      contact={contact}
      edition={edition}
      locale={locale}
    />
  );
}

// The gate runs before DraftSwap and with no <Suspense>, so a missing or
// hidden case study is a real 404, or a redirect when one matches.
export default async function Page({
  params,
}: PageProps<"/[edition]/work/[slug]">) {
  const { slug } = await params;
  const { edition, locale, market } = await getEdition();
  const work = await readWork(locale, market, slug);
  if (!work) {
    return redirectOrNotFound(editionPath(edition, workPath(slug)));
  }
  const settings = await getSiteSettings(locale, market);
  const contact = { whatsapp: settings?.whatsapp, email: settings?.email };

  return (
    <>
      <CaseStudyJsonLd work={work} edition={edition} locale={locale} />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <CaseStudy
              work={work}
              contact={contact}
              edition={edition}
              locale={locale}
            />
          }
          draft={
            <DraftCaseStudy slug={slug} published={work} contact={contact} />
          }
        />
      </main>
    </>
  );
}
