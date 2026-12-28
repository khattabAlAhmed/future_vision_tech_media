import Link from "next/link";
import { stegaClean } from "next-sanity";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { RoomLive } from "./gate";
import { StillRoom } from "./still-room";
import type { RoomWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 24;

/**
 * The page's first screen (AC-B1): the real title, summary and quote button
 * beside a finished picture of the room, and under them the window's glass.
 */
export function Room({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: RoomWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const isLong = stegaClean(service.title).length > shortTitle;
  return (
    <RoomLive
      locale={locale}
      words={words.bench}
      picture={
        <StillRoom
          locale={locale}
          label={words.bench.things.join(locale === "ar" ? "، " : ", ")}
        />
      }
    >
      <nav aria-label={pathName[locale]} className="bi-path">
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
      {service.summary ? <p className="bi-lead">{service.summary}</p> : null}
      <Button href={quoteHref(contact, edition)} size="lg">
        {words.quote}
      </Button>
    </RoomLive>
  );
}
