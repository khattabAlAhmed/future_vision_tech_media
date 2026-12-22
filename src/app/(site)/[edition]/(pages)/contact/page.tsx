import type { Metadata } from "next";

import { ContactBody } from "@/components/contact/contact-body";
import { JsonLd } from "@/components/seo/json-ld";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { breadcrumbNode, contactPageNode, graph } from "@/lib/seo/json-ld";
import { pageMetadata } from "@/lib/seo/metadata";
import { getSiteUrl } from "@/lib/site-url";
import { getSiteSettings } from "@/sanity/lib/site-settings";

// The contact page and form (spec 0016, feature 15).

const contactPath = "/contact";

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getEdition();
  const { ui } = dictionaryFor(locale);
  return pageMetadata({
    path: contactPath,
    seo: {
      title: ui.contact.title,
      description: ui.contact.description,
      image: null,
    },
  });
}

export default async function Page() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const settings = await getSiteSettings(locale, market);
  const origin = getSiteUrl().origin;
  const { title, description } = dictionary.ui.contact;

  return (
    <>
      <JsonLd
        data={graph(
          contactPageNode(
            { name: title, description, path: contactPath },
            edition,
            origin,
          ),
          breadcrumbNode(
            [{ name: title, path: contactPath }],
            edition,
            origin,
            dictionary,
          ),
        )}
      />
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <ContactBody
          edition={edition}
          locale={locale}
          contact={{ whatsapp: settings?.whatsapp, email: settings?.email }}
          map={settings}
        />
      </main>
    </>
  );
}
