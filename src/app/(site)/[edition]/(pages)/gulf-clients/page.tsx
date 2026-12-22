import type { Metadata } from "next";

import { GulfBody } from "@/components/gulf/gulf-body";
import { readDraftGulf, readGulf } from "@/components/gulf/gulf-data";
import type { MapContent } from "@/components/maps/country-map";
import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import { breadcrumbNode, graph, webPageNode } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { redirectOrNotFound } from "@/lib/seo/redirects";
import { getSiteUrl } from "@/lib/site-url";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The Working with Gulf clients page (spec 0018, feature 19).

const gulfPath = "/gulf-clients";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, market } = await getEdition();
  const { ui } = dictionaryFor(locale);
  const data = await readGulf(locale, market);
  return pageMetadata({
    path: gulfPath,
    seo: {
      title: ui.gulf.title,
      description: data?.intro ?? ui.gulf.description,
      image: null,
    },
  });
}

type Contact = { whatsapp?: string | null; email?: string | null };

// The draft branch of DraftSwap: rendered only in draft mode.
async function DraftGulf({
  published,
  contact,
  map,
}: {
  published: NonNullable<Awaited<ReturnType<typeof readGulf>>>;
  contact: Contact;
  map: MapContent | null;
}) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const [draft, settings] =
    options.perspective === "published"
      ? [null, null]
      : await Promise.all([
          readDraftGulf(locale, market, options),
          getSiteSettings(locale, market, options),
        ]);
  return (
    <GulfBody
      data={draft ?? published}
      contact={contact}
      map={settings ?? map}
      locale={locale}
    />
  );
}

// With no intro or no complete topic there is no page: a real 404, and the
// nav and sitemap leave it out (spec 0018, AC-4).
export default async function Page() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const [data, settings] = await Promise.all([
    readGulf(locale, market),
    getSiteSettings(locale, market),
  ]);
  if (!data?.ready) {
    return redirectOrNotFound(editionPath(edition, gulfPath));
  }
  const origin = getSiteUrl().origin;
  const contact = { whatsapp: settings?.whatsapp, email: settings?.email };
  const title = dictionary.ui.gulf.title;
  const description = data.intro ?? dictionary.ui.gulf.description;

  return (
    <>
      <JsonLd
        data={graph(
          webPageNode(
            { name: title, description, path: gulfPath },
            edition,
            origin,
          ),
          breadcrumbNode(
            [{ name: title, path: gulfPath }],
            edition,
            origin,
            dictionary,
          ),
        )}
      />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <GulfBody
              data={data}
              contact={contact}
              map={settings}
              locale={locale}
            />
          }
          draft={
            <DraftGulf published={data} contact={contact} map={settings} />
          }
        />
      </main>
    </>
  );
}
