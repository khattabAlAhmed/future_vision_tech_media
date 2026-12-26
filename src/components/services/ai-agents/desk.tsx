import Link from "next/link";
import { stegaClean } from "next-sanity";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { DeskLive } from "./gate";
import type { DeskWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 24;

/**
 * The page's first screen (AC-A1): the real title, summary and quote button
 * beside the desk of a sample showroom, with its first message answered.
 */
export function Desk({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: DeskWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const isLong = stegaClean(service.title).length > shortTitle;
  return (
    <DeskLive market={editions[edition].market} words={words.example}>
      <div className="aa-intro">
        <nav aria-label={pathName[locale]} className="aa-path">
          <ol>
            <li>
              <Link href={editionPath(edition, "")}>{shell.home}</Link>
            </li>
            <li>
              <Link href={editionPath(edition, `/${service.side}`)}>
                {shell.door[service.side].name}
              </Link>
            </li>
            <li>
              <Link
                href={editionPath(edition, `/services/${service.slug}`)}
                aria-current="page"
              >
                {service.title}
              </Link>
            </li>
          </ol>
        </nav>
        <h1 id="service-title" data-long={isLong || undefined}>
          {service.title}
        </h1>
        {service.summary ? <p className="aa-lead">{service.summary}</p> : null}
        <Button href={quoteHref(contact, edition)} size="lg">
          {words.quote}
        </Button>
      </div>
    </DeskLive>
  );
}
