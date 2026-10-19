import type {
  ContactPoint,
  Organization,
  PostalAddress,
  WebSite,
} from "schema-dts";

import type { Dictionary } from "@/lib/i18n/dictionary";
import { editions, type Edition, type Market } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { urlFor } from "@/sanity/lib/image";
import type { OrganizationQueryResult } from "@/sanity/types";

import { country, orgId, orgRef } from "./ids";

export type OrganizationFacts = NonNullable<OrganizationQueryResult>;

// The public address is in Yemen; the country is a constant, never a field.
const addressCountry = "YE";

function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** Copies only the filled values, so an empty fact is left out, never blank. */
function compact<T extends object>(
  value: T,
): { [K in keyof T]?: NonNullable<T[K]> } {
  return Object.fromEntries(
    Object.entries(value).filter(([, item]) =>
      Array.isArray(item) ? item.length > 0 : item != null && item !== "",
    ),
  ) as { [K in keyof T]?: NonNullable<T[K]> };
}

function postalAddress(
  address: OrganizationFacts["address"],
): PostalAddress | undefined {
  if (!address || !filled(address.locality)) return undefined;
  return {
    "@type": "PostalAddress",
    ...compact({
      streetAddress: address.streetAddress,
      addressLocality: address.locality,
      addressRegion: address.region,
      postalCode: address.postalCode,
    }),
    addressCountry,
  };
}

function contactPoint(
  telephone: string,
  market: Market,
  dictionary: Dictionary,
): ContactPoint {
  return {
    "@type": "ContactPoint",
    telephone,
    areaServed: country(market, dictionary),
    contactType: "customer service",
    availableLanguage: ["ar", "en"],
  };
}

/**
 * The company, in full, for the home page (spec 0006, AC-8). Every fact comes
 * from site settings and is the same on all four editions; only the language
 * of the names changes. Empty facts are left out, never thrown on. The Saudi
 * phone is a contact line, not an office: no Saudi address ever appears.
 */
export function organizationNode(
  facts: OrganizationFacts,
  edition: Edition,
  origin: string,
  dictionary: Dictionary,
): Organization {
  const phones = [
    filled(facts.phone) ? contactPoint(facts.phone, "ye", dictionary) : null,
    filled(facts.saPhone)
      ? contactPoint(facts.saPhone, "sa", dictionary)
      : null,
  ].filter((point) => point !== null);

  return {
    "@type": "Organization",
    "@id": orgId(origin),
    ...compact({
      name: facts.brandShort,
      legalName: facts.brandFull,
      url: `${origin}${editionPath(edition)}`,
      logo: facts.logo?.asset
        ? {
            "@type": "ImageObject" as const,
            url: urlFor(facts.logo)
              .width(512)
              .height(512)
              .fit("max")
              .format("png")
              .url(),
          }
        : null,
      foundingDate:
        facts.foundedYear != null ? String(facts.foundedYear) : null,
      address: postalAddress(facts.address),
      areaServed: [country("ye", dictionary), country("sa", dictionary)],
      email: facts.email,
      contactPoint: phones,
      sameAs: (facts.sameAs ?? []).filter(filled),
      description: facts.description,
    }),
  };
}

/** The edition's site, published by the company (spec 0006, AC-8). */
export function websiteNode(
  facts: Pick<OrganizationFacts, "brandShort">,
  edition: Edition,
  origin: string,
): WebSite {
  const url = `${origin}${editionPath(edition)}`;
  return {
    "@type": "WebSite",
    "@id": `${url}#website`,
    url,
    ...compact({ name: facts.brandShort }),
    inLanguage: editions[edition].hreflang,
    publisher: orgRef(origin),
  };
}
