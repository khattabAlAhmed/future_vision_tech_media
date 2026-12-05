import type { Metadata } from "next";

import { AboutBody, splitStory } from "@/components/about/about-body";
import { readAbout, readDraftAbout } from "@/components/about/about-data";
import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import {
  aboutPageNode,
  breadcrumbNode,
  graph,
  personNode,
} from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { redirectOrNotFound } from "@/lib/seo/redirects";
import { getSiteUrl } from "@/lib/site-url";
import { DraftSwap } from "@/sanity/lib/draft-swap";
import { urlFor } from "@/sanity/lib/image";
import { getDynamicFetchOptions } from "@/sanity/lib/live";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The About page (spec 0014, feature 14).

const aboutPath = "/about";

export async function generateMetadata(): Promise<Metadata> {
  const { locale, market } = await getEdition();
  const { ui } = dictionaryFor(locale);
  const data = await readAbout(locale, market);
  return pageMetadata({
    path: aboutPath,
    seo: {
      title: ui.about.title,
      description: splitStory(data.about?.story).lead ?? ui.about.description,
      image: null,
    },
  });
}

type Contact = { whatsapp?: string | null; email?: string | null };

// The draft branch of DraftSwap: rendered only in draft mode, so its
// cookies() read never runs for visitors or the prerender.
async function DraftAbout({
  published,
  contact,
}: {
  published: Awaited<ReturnType<typeof readAbout>>;
  contact: Contact;
}) {
  const { locale, market } = await getEdition();
  const options = await getDynamicFetchOptions();
  const draft =
    options.perspective === "published"
      ? null
      : await readDraftAbout(locale, market, options);
  return (
    <AboutBody data={draft ?? published} contact={contact} locale={locale} />
  );
}

// With no story there is no About page: a real 404, outside <Suspense>,
// and the nav hides its link (spec 0014, AC-4).
export default async function Page() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const [data, settings] = await Promise.all([
    readAbout(locale, market),
    getSiteSettings(locale, market),
  ]);
  if (!data.about?.story?.length) {
    return redirectOrNotFound(editionPath(edition, aboutPath));
  }
  const origin = getSiteUrl().origin;
  const contact = { whatsapp: settings?.whatsapp, email: settings?.email };
  const title = dictionary.ui.about.title;
  const description =
    splitStory(data.about.story).lead ?? dictionary.ui.about.description;

  return (
    <>
      <JsonLd
        data={graph(
          aboutPageNode(
            { name: title, description, path: aboutPath },
            edition,
            origin,
          ),
          breadcrumbNode(
            [{ name: title, path: aboutPath }],
            edition,
            origin,
            dictionary,
          ),
          ...data.team.flatMap((member) =>
            member.name
              ? [
                  personNode(
                    {
                      name: member.name,
                      jobTitle: member.role,
                      image: member.photo?.image?.asset
                        ? urlFor(member.photo.image).width(800).url()
                        : null,
                    },
                    origin,
                  ),
                ]
              : [],
          ),
        )}
      />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <DraftSwap
          published={
            <AboutBody data={data} contact={contact} locale={locale} />
          }
          draft={<DraftAbout published={data} contact={contact} />}
        />
      </main>
    </>
  );
}
