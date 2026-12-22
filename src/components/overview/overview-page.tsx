import "server-only";

import { JsonLd } from "@/components/seo/json-ld";
import { BuiltOverview } from "@/components/worlds/built/built-overview";
import { SeenOverview } from "@/components/worlds/seen/seen-overview";
import type { DoorWorld, WorldService } from "@/components/worlds/types";
import {
  cleanServices,
  doorWorldTags,
  readDoorWorld,
} from "@/components/worlds/world-data";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale, Market } from "@/lib/i18n/editions";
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

import { overviewPath } from "./overview-path";

// The Built and Seen overview pages (feature 11): one shared page, called by
// `built/page.tsx` and `seen/page.tsx` with their side.

/** Every `_type` the page reads. */
const overviewTags = [
  ...new Set(["service", "siteSettings", ...doorWorldTags]),
];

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
): Promise<WorldService[]> {
  const list = await fetchSanity({
    query: servicesListQuery,
    params: { ...listParams(locale, market, options.perspective), side },
    tags: overviewTags,
    ...options,
  });
  return cleanServices(list);
}

/** What the page passes to `pageMetadata()`: the door intro is the description. */
export async function overviewSeo(side: Side): Promise<PageMetadataInput> {
  const { locale, market } = await getEdition();
  const { ui } = dictionaryFor(locale);
  const settings = await getSiteSettings(locale, market);
  return {
    path: overviewPath[side],
    shareKind: side,
    seo: {
      title: ui.overview.title[side],
      description: settings?.doors?.[side] ?? ui.overview.description[side],
      image: null,
    },
  };
}

type Settings = Awaited<ReturnType<typeof getSiteSettings>>;

/** The door's template, pure (spec 0010, R-3; spec 0019.1). */
function OverviewBody({
  side,
  services,
  world,
  settings,
  contactSettings,
  edition,
  locale,
}: {
  side: Side;
  services: WorldService[];
  world: DoorWorld;
  settings: Settings;
  contactSettings: Settings;
  edition: Edition;
  locale: Locale;
}) {
  const contact = {
    whatsapp: contactSettings?.whatsapp,
    email: contactSettings?.email,
  };
  if (side === "built") {
    return (
      <BuiltOverview
        services={services}
        world={world}
        contact={contact}
        brandShort={settings?.brandShort}
        city={settings?.city}
        edition={edition}
        locale={locale}
      />
    );
  }
  return (
    <SeenOverview
      services={services}
      world={world}
      contact={contact}
      edition={edition}
      locale={locale}
    />
  );
}

// The draft branch of DraftSwap: rendered only in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftOverview({
  side,
  published,
  publishedWorld,
}: {
  side: Side;
  published: WorldService[];
  publishedWorld: DoorWorld;
}) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const isDraft = options.perspective !== "published";
  const [draft, draftWorld] = isDraft
    ? await Promise.all([
        readServices(locale, market, side, options),
        readDoorWorld(locale, market, side, options),
      ])
    : [null, null];
  // The text follows the draft; the quote links always use published
  // contact details.
  const [settings, contactSettings] = await Promise.all([
    getSiteSettings(locale, market, options),
    getSiteSettings(locale, market),
  ]);
  return (
    <OverviewBody
      side={side}
      services={draft ?? published}
      world={draftWorld ?? publishedWorld}
      settings={settings}
      contactSettings={contactSettings}
      edition={edition}
      locale={locale}
    />
  );
}

/** The page: published first (spec 0010), structured data outside DraftSwap. */
export async function OverviewPage({ side }: { side: Side }) {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const [services, world, settings] = await Promise.all([
    readServices(locale, market, side),
    readDoorWorld(locale, market, side, publishedOptions),
    getSiteSettings(locale, market),
  ]);
  const origin = getSiteUrl().origin;
  const title = dictionary.ui.overview.title[side];
  const path = overviewPath[side];

  // data-world sits outside DraftSwap: the door comes from the route.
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
      <main
        id="main"
        tabIndex={-1}
        data-world={side}
        className="focus:outline-none"
      >
        <DraftSwap
          published={
            <OverviewBody
              side={side}
              services={services}
              world={world}
              settings={settings}
              contactSettings={settings}
              edition={edition}
              locale={locale}
            />
          }
          draft={
            <DraftOverview
              side={side}
              published={services}
              publishedWorld={world}
            />
          }
        />
      </main>
    </>
  );
}
