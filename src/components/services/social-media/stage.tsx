import Link from "next/link";
import { stegaClean } from "next-sanity";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { StageLive } from "./gate";
import { PostFacts } from "./parts";
import { firstMonths, goals } from "./plan";
import type { SocialWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** A longer title takes a smaller size, and more than one line. */
const shortTitle = 34;

/**
 * The three months in words. A page without code shows them, and the stage
 * reads the sentence of an open window here (stage-live.tsx).
 */
function Months({
  locale,
  words: { stage, plan, months },
}: {
  locale: Locale;
  words: SocialWords;
}) {
  return (
    <div className="sm-plain sm-months">
      {goals.map((goal) => (
        <div key={goal}>
          <h3>{stage.goals[goal]}</h3>
          <ol>
            {firstMonths[goal].map((post) => (
              <li key={post.id} id={`sm-${goal}-${post.id}`}>
                <PostFacts
                  post={post}
                  sentence={months[goal][post.id] ?? ""}
                  words={plan}
                  locale={locale}
                />
              </li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  );
}

/**
 * The page's first screen (AC-H1): the real title, summary and quote button,
 * beside the house with the launch month lit.
 */
export function Stage({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: SocialWords }) {
  const { shell } = dictionaryFor(locale).ui;
  const isLong = stegaClean(service.title).length > shortTitle;
  return (
    <StageLive
      locale={locale}
      words={words.stage}
      plan={words.plan}
      plain={<Months locale={locale} words={words} />}
    >
      <nav aria-label={pathName[locale]} className="sm-path">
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
      {service.summary ? <p className="sm-lead">{service.summary}</p> : null}
      <Button href={quoteHref(contact, edition)} size="lg">
        {words.stage.quote}
      </Button>
    </StageLive>
  );
}
