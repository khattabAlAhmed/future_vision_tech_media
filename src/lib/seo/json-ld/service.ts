import type { Service } from "schema-dts";

import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition, Market } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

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
  return {
    "@type": "Service",
    name,
    description,
    url: `${origin}${editionPath(edition, path)}`,
    serviceType: dictionary.seo.side[side],
    areaServed: markets.map((market) => country(market, dictionary)),
    provider: orgRef(origin),
  };
}
