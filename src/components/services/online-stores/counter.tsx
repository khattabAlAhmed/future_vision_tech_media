import Link from "next/link";
import { stegaClean } from "next-sanity";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { CounterLive } from "./gate";
import type { CounterWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 20;

/**
 * The page's first screen (AC-S1): the real title, summary and quote button,
 * and under them the counter between a sample shop and its owner.
 */
export function Counter({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: CounterWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const isLong = stegaClean(service.title).length > shortTitle;
  return (
    <section aria-labelledby="service-title" className="os-stage">
      <div className="os-band">
        <div className="os-title">
          <nav aria-label={pathName[locale]} className="os-path">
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
        </div>
        <div className="os-lead">
          {service.summary ? <p>{service.summary}</p> : null}
          <Button href={quoteHref(contact, edition)} size="lg">
            {words.quote}
          </Button>
        </div>
        <div className="os-ask">
          <p className="os-invite">{words.invite}</p>
          <p className="os-note">{words.note}</p>
        </div>
      </div>
      <CounterLive
        market={editions[edition].market}
        locale={locale}
        words={words.shop}
      />
    </section>
  );
}
