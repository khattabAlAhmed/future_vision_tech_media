import type { Metadata } from "next";

import { JsonLd } from "@/components/seo/json-ld";
import { workPath, type WorkItem } from "@/components/work/work-card";
import { readWorkList } from "@/components/work/work-data";
import { WorkListing } from "@/components/work/work-listing";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import { breadcrumbNode, graph, itemListNode } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { redirectOrNotFound } from "@/lib/seo/redirects";
import { getSiteUrl } from "@/lib/site-url";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The work listing (spec 0013, features 12): every visible case study,
// prerendered, with a client filter over the list.

const listingPath = "/work";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getEdition();
  const { ui } = dictionaryFor(locale);
  return pageMetadata({
    path: listingPath,
    seo: {
      title: ui.work.title,
      description: ui.work.description,
      image: null,
    },
  });
}

type Contact = { whatsapp?: string | null; email?: string | null };

// The draft branch of DraftSwap: rendered only in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftListing({
  published,
  contact,
}: {
  published: WorkItem[];
  contact: Contact;
}) {
  const { edition, locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readWorkList(locale, market, options);
  return (
    <WorkListing
      items={draft ?? published}
      contact={contact}
      edition={edition}
      locale={locale}
    />
  );
}

// With no visible case study there is no listing: a real 404, outside
// <Suspense>, and the nav hides its link (spec 0013, AC-5).
export default async function Page() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const [items, settings] = await Promise.all([
    readWorkList(locale, market),
    getSiteSettings(locale, market),
  ]);
  if (items.length === 0) {
    return redirectOrNotFound(editionPath(edition, listingPath));
  }
  const origin = getSiteUrl().origin;
  const contact = { whatsapp: settings?.whatsapp, email: settings?.email };
  const title = dictionary.ui.work.title;

  return (
    <>
      <JsonLd
        data={graph(
          breadcrumbNode(
            [{ name: title, path: listingPath }],
            edition,
            origin,
            dictionary,
          ),
          itemListNode(
            title,
            items.map((item) => ({
              name: item.title,
              path: workPath(item.slug),
            })),
            edition,
            origin,
          ),
        )}
      />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <WorkListing
              items={items}
              contact={contact}
              edition={edition}
              locale={locale}
            />
          }
          draft={<DraftListing published={items} contact={contact} />}
        />
      </main>
    </>
  );
}
