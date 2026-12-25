import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition } from "@/lib/i18n/editions";
import { serviceNode } from "@/lib/seo/json-ld/service";

import type { ServicePageProps } from "../types";

// What the stage's fourth layer shows (spec 0023.1, AC-W3): the title, the
// address and the data this very page gives to search engines, made by the
// same builders as the page's own head. Never an example written by hand.

/** One line of the shortened data. A list keeps its items apart. */
export interface DataLine {
  key: string;
  value: string | readonly string[];
}

export interface SearchData {
  /** The page's own title for search engines, or null when it is the headline. */
  title: string | null;
  /** The brand after the title, or nothing when the title already ends so. */
  suffix: string;
  /** The address as a search result writes it: host, then each step. */
  address: string;
  description: string | null;
  lines: readonly DataLine[];
}

/** The same rule as `fullTitle()` in lib/seo/metadata.ts, in two parts. */
const suffixFor = (title: string, brand: string) =>
  !brand || title === brand || title.endsWith(` | ${brand}`)
    ? ""
    : ` | ${brand}`;

/** What the short form keeps of the node, in this order. */
const kept = [
  "@type",
  "name",
  "serviceType",
  "areaServed",
  "provider",
  "url",
] as const;

/** A name or an id instead of the whole object. */
function shorten(value: unknown): DataLine["value"] {
  if (Array.isArray(value)) return value.map((item) => String(shorten(item)));
  if (typeof value !== "object" || value === null) return String(value);
  const { name, "@id": id } = value as { name?: unknown; "@id"?: unknown };
  return String(name ?? id ?? "");
}

export function searchData(
  {
    service,
    edition,
  }: { service: ServicePageProps["service"]; edition: Edition },
  title: string,
  brand: string,
  origin: string,
  dictionary: Dictionary,
): SearchData {
  const node: object = Object(
    serviceNode(
      {
        name: title,
        description: service.summary ?? "",
        path: `/services/${service.slug}`,
        side: service.side,
        markets: service.markets,
      },
      edition,
      origin,
      dictionary,
    ),
  );
  const facts = new Map<string, unknown>(Object.entries(node));
  const { host, pathname } = new URL(String(facts.get("url")));
  const own = service.seo.title?.trim() ? service.seo.title : title;
  return {
    title: own === title ? null : own,
    suffix: suffixFor(own, brand),
    address: [host, ...pathname.split("/").filter(Boolean)].join(" › "),
    description: service.seo.description?.trim()
      ? service.seo.description
      : null,
    lines: kept.map((key) => ({ key, value: shorten(facts.get(key)) })),
  };
}
