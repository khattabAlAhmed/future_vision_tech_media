import "server-only";

import { stegaClean } from "next-sanity";

import { toWorkItem } from "@/components/work/work-data";
import type { Locale, Market } from "@/lib/i18n/editions";
import { fetchSanity } from "@/sanity/lib/fetch";
import type { DynamicFetchOptions } from "@/sanity/lib/live";
import { listParams } from "@/sanity/lib/params";
import { homePageQuery } from "@/sanity/lib/queries";

import type { HomeService, HomeTestimonial } from "./home-body";

/** Every `_type` the home blocks read (spec 0015); site settings is read apart. */
export const homeTags = [
  "service",
  "work",
  "sector",
  "client",
  "testimonial",
  "siteSettings",
];

const publishedOptions: DynamicFetchOptions = {
  perspective: "published",
  stega: false,
};

/**
 * The home blocks, cleaned into what the body renders: an entry with no
 * slug, title, quote or name is dropped, so no block is ever half empty.
 */
export async function readHomeBlocks(
  locale: Locale,
  market: Market,
  options: DynamicFetchOptions = publishedOptions,
) {
  const data = await fetchSanity({
    query: homePageQuery,
    params: listParams(locale, market, options.perspective),
    tags: homeTags,
    ...options,
  });
  const services: HomeService[] = data.services.flatMap((service) => {
    const slug = stegaClean(service.slug);
    const side = stegaClean(service.side);
    return slug && side && service.title?.trim()
      ? [{ slug, side, title: service.title }]
      : [];
  });
  const work = data.work.flatMap((entry) => {
    const item = toWorkItem(entry);
    return item ? [item] : [];
  });
  const testimonials: HomeTestimonial[] = data.testimonials.flatMap((item) =>
    item.quote?.trim() && item.personName?.trim()
      ? [
          {
            id: item._id,
            quote: item.quote,
            isTranslated: item.isTranslated,
            personName: item.personName,
            personRole: item.personRole,
            clientName: item.client?.name ?? null,
          },
        ]
      : [],
  );
  // The Gulf clients invite: the Saudi version only, while the page exists.
  const gulfInvite =
    market === "sa" && data.gulf?.ready && data.gulf.intro?.trim()
      ? { intro: data.gulf.intro }
      : null;
  // The Seen panel's mini world (spec 0019.1, AC-D17); none means the drawn eye.
  const seenHeroImage = data.seenHeroImage?.image?.asset
    ? data.seenHeroImage
    : null;
  return { services, work, testimonials, gulfInvite, seenHeroImage };
}
