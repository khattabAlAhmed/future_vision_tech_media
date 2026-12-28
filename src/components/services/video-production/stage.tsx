import Link from "next/link";
import { stegaClean } from "next-sanity";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { StageLive } from "./gate";
import { lightNames } from "./light";
import { Iso } from "./parts";
import { lensNames } from "./pictures";
import { lookNames, placeNames } from "./shot-state";
import type { StageWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 34;

/** What every control does, as text, for a page without code. */
function Plain({ locale, words }: { locale: Locale; words: StageWords }) {
  const [warm, cool] = words.ends;
  const names = { warm, mid: null, cool };
  const lists = [
    {
      title: words.lamp,
      items: placeNames.map((name) => [words.places[name], words.say[name]]),
    },
    {
      title: words.kelvin,
      items: lightNames.map((name) => [names[name], words.say[name]]),
    },
    {
      title: words.lens,
      items: lensNames.map((name) => [
        words.lenses[name],
        words.say.lens[name],
      ]),
    },
    {
      title: words.look,
      items: lookNames.map((name) => [words.looks[name], words.say.look[name]]),
    },
  ];
  return (
    <div className="vp-plain">
      {lists.map(({ title, items }) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map(([name, text]) => (
              <li key={text}>
                {name ? <b>{name}</b> : null}{" "}
                <Iso text={text ?? ""} locale={locale} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/**
 * The page's first screen (AC-V1): the real title, summary and quote button,
 * and under them one frame of film the visitor directs.
 */
export function Stage({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: StageWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const isLong = stegaClean(service.title).length > shortTitle;
  return (
    <StageLive
      locale={locale}
      words={words}
      plain={<Plain locale={locale} words={words} />}
    >
      <div className="vp-band">
        <div>
          <nav aria-label={pathName[locale]} className="vp-path">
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
        <div className="vp-lead">
          {service.summary ? <p>{service.summary}</p> : null}
          <Button href={quoteHref(contact, edition)} size="lg">
            {words.quote}
          </Button>
        </div>
      </div>
    </StageLive>
  );
}
