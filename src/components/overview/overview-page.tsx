import "server-only";

import { stegaClean } from "next-sanity";

import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale, Market } from "@/lib/i18n/editions";
import type { Side } from "@/lib/nav/nav";
import { breadcrumbNode, graph, itemListNode } from "@/lib/seo/json-ld";
import type { PageMetadataInput } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/site-url";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { fetchSanity } from "@/sanity/lib/fetch";
import {
  getDynamicFetchOptions,
  type DynamicFetchOptions,
} from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { servicesListQuery } from "@/sanity/lib/queries";
import { getSiteSettings } from "@/sanity/lib/site-settings";

import {
  DoorOverview,
  overviewPath,
  type OverviewService,
} from "./door-overview";

// The Built and Seen overview pages (feature 11): one shared page, called by
// `built/page.tsx` and `seen/page.tsx` with their side.

/** Every `_type` the page reads. */
const overviewTags = ["service", "siteSettings"];

const publishedOptions: DynamicFetchOptions = {
  perspective: "published",
  stega: false,
};

/**
 * The door's visible services whose market fits, in dashboard order. A
 * service with no slug or title is dropped, so no card is ever empty.
 */
async function readServices(
  locale: Locale,
  market: Market,
  side: Side,
  options: DynamicFetchOptions = publishedOptions,
): Promise<OverviewService[]> {
  const list = await fetchSanity({
    query: servicesListQuery,
    params: { ...listParams(locale, market, options.perspective), side },
    tags: overviewTags,
    ...options,
  });
  return list.flatMap(({ slug, title, summary, coverImage }) => {
    const cleanSlug = stegaClean(slug);
    return cleanSlug && title?.trim()
      ? [{ slug: cleanSlug, title, summary, coverImage }]
      : [];
  });
}

/** What the page passes to `pageMetadata()`: the door intro is the description. */
export async function overviewSeo(side: Side): Promise<PageMetadataInput> {
  const { locale, market } = await getEdition();
  const { ui } = dictionaryFor(locale);
  const settings = await getSiteSettings(locale, market);
  return {
    path: overviewPath[side],
    seo: {
      title: ui.overview.title[side],
      description: settings?.doors?.[side] ?? ui.overview.description[side],
      image: null,
    },
  };
}

type Settings = Awaited<ReturnType<typeof getSiteSettings>>;

const introsOf = (settings: Settings) => ({
  built: settings?.doors?.built,
  seen: settings?.doors?.seen,
});

// The draft branch of DraftSwap: rendered only in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftOverview({
  side,
  published,
}: {
  side: Side;
  published: OverviewService[];
}) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readServices(locale, market, side, options);
  // The intros follow the draft; the quote block always uses published
  // contact details.
  const [settings, contactSettings] = await Promise.all([
    getSiteSettings(locale, market, options),
    getSiteSettings(locale, market),
  ]);
  return (
    <DoorOverview
      side={side}
      services={draft ?? published}
      intros={introsOf(settings)}
      contact={{
        whatsapp: contactSettings?.whatsapp,
        email: contactSettings?.email,
      }}
      edition={edition}
      locale={locale}
    />
  );
}

/** The page: published first (spec 0010), structured data outside DraftSwap. */
export async function OverviewPage({ side }: { side: Side }) {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const [services, settings] = await Promise.all([
    readServices(locale, market, side),
    getSiteSettings(locale, market),
  ]);
  const origin = getSiteUrl().origin;
  const title = dictionary.ui.overview.title[side];
  const path = overviewPath[side];

  return (
    <>
      <JsonLd
        data={graph(
          breadcrumbNode(
            [{ name: dictionary.ui.shell.door[side].name, path }],
            edition,
            origin,
            dictionary,
          ),
          itemListNode(
            title,
            services.map((service) => ({
              name: service.title,
              path: `/services/${service.slug}`,
            })),
            edition,
            origin,
          ),
        )}
      />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <DoorOverview
              side={side}
              services={services}
              intros={introsOf(settings)}
              contact={{ whatsapp: settings?.whatsapp, email: settings?.email }}
              edition={edition}
              locale={locale}
            />
          }
          draft={<DraftOverview side={side} published={services} />}
        />
      </main>
    </>
  );
}
