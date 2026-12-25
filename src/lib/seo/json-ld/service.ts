import type { Service, Thing, WebPage } from "schema-dts";

import type { Dictionary } from "@/lib/i18n/dictionary";
import { editions, type Edition, type Market } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { breadcrumbNode } from "./breadcrumb";
import { faqPageNode, type FaqItem } from "./faq-page";
import { country, orgRef } from "./ids";

export interface ServiceFacts {
  name: string;
  description: string;
  /** After the edition, for example `/services/web-development`. */
  path: string;
  side: "built" | "seen";
  /** Where the service is offered: `marketsFor(item.market, "service")`. */
  markets: readonly Market[];
}

/** The service's `@id` on its own page, so the page node can point to it. */
const serviceId = (url: string) => `${url}#service`;

/**
 * One service (spec 0006, AC-9). Never an offer or a price: the site only
 * ever says "request a quote".
 */
export function serviceNode(
  { name, description, path, side, markets }: ServiceFacts,
  edition: Edition,
  origin: string,
  dictionary: Dictionary,
): Service {
  const url = `${origin}${editionPath(edition, path)}`;
  return {
    "@type": "Service",
    "@id": serviceId(url),
    name,
    description,
    url,
    serviceType: dictionary.seo.side[side],
    areaServed: markets.map((market) => country(market, dictionary)),
    provider: orgRef(origin),
  };
}

/**
 * The page a service has (spec 0023, AC-5): its language, its last change
 * and the service it is about, by `@id` only. Never an offer, price, rating
 * or review.
 */
export function servicePageNode(
  {
    name,
    path,
    updatedAt,
  }: Pick<ServicePageFacts, "name" | "path" | "updatedAt">,
  edition: Edition,
  origin: string,
): WebPage {
  const url = `${origin}${editionPath(edition, path)}`;
  return {
    "@type": "WebPage",
    "@id": `${url}#webpage`,
    name,
    url,
    inLanguage: editions[edition].hreflang,
    dateModified: updatedAt,
    about: { "@id": serviceId(url) },
  };
}

export interface ServicePageFacts extends ServiceFacts {
  /** The service's `_updatedAt`. */
  updatedAt: string;
  /** Only the questions the page shows. */
  faq: readonly FaqItem[];
}

/**
 * Everything a service page says about itself (spec 0023, AC-5), the same
 * for the shared page and a main page: the service, the page, the path Home,
 * side, service, and the questions when there are any.
 */
export function servicePageNodes(
  { updatedAt, faq, ...service }: ServicePageFacts,
  edition: Edition,
  origin: string,
  dictionary: Dictionary,
): Thing[] {
  const { name, path, side } = service;
  return [
    serviceNode(service, edition, origin, dictionary),
    servicePageNode({ name, path, updatedAt }, edition, origin),
    breadcrumbNode(
      [
        { name: dictionary.ui.shell.door[side].name, path: `/${side}` },
        { name, path },
      ],
      edition,
      origin,
      dictionary,
    ),
    ...(faq.length > 0 ? [faqPageNode(faq)] : []),
  ];
}
