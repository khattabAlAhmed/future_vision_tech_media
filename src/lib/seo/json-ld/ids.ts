import type { Graph, Thing } from "schema-dts";

import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Market } from "@/lib/i18n/editions";

// Shared pieces of the structured data builders (spec 0006, AC-8, AC-9).
// `origin` is the canonical origin with no trailing slash, from getSiteUrl().

/** The company's one `@id`, the same on every edition. */
export function orgId(origin: string): string {
  return `${origin}/#organization`;
}

/** Every node but the Organization refers to the company only by `@id`. */
export function orgRef(origin: string): { "@id": string } {
  return { "@id": orgId(origin) };
}

/** A market as a schema.org `Country`, named in the page language. */
export function country(market: Market, dictionary: Dictionary) {
  return { "@type": "Country", name: dictionary.market[market] } as const;
}

/** One JSON-LD document holding several nodes. */
export function graph(...nodes: Thing[]): Graph {
  return { "@context": "https://schema.org", "@graph": nodes };
}
