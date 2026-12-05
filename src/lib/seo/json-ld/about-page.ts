import type { AboutPage, ContactPage, Person, WebPage } from "schema-dts";

import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { orgRef } from "./ids";

/**
 * The About page (spec 0014, AC-5): about the company, by `@id` only.
 * Never an offer, price, rating or review.
 */
export function aboutPageNode(
  {
    name,
    description,
    path,
  }: { name: string; description: string; path: string },
  edition: Edition,
  origin: string,
): AboutPage {
  return {
    "@type": "AboutPage",
    name,
    description,
    url: `${origin}${editionPath(edition, path)}`,
    about: orgRef(origin),
  };
}

/** A team member who works for the company, with a photo URL when set. */
export function personNode(
  {
    name,
    jobTitle,
    image,
  }: { name: string; jobTitle?: string | null; image?: string | null },
  origin: string,
): Person {
  return {
    "@type": "Person",
    name,
    ...(jobTitle ? { jobTitle } : {}),
    ...(image ? { image } : {}),
    worksFor: orgRef(origin),
  };
}

/** The contact page (spec 0016): how to reach the company, by `@id` only. */
export function contactPageNode(
  {
    name,
    description,
    path,
  }: { name: string; description: string; path: string },
  edition: Edition,
  origin: string,
): ContactPage {
  return {
    "@type": "ContactPage",
    name,
    description,
    url: `${origin}${editionPath(edition, path)}`,
    about: orgRef(origin),
  };
}

/** A plain page about the company, such as Working with Gulf clients (spec 0018). */
export function webPageNode(
  {
    name,
    description,
    path,
  }: { name: string; description: string; path: string },
  edition: Edition,
  origin: string,
): WebPage {
  return {
    "@type": "WebPage",
    name,
    description,
    url: `${origin}${editionPath(edition, path)}`,
    about: orgRef(origin),
  };
}
