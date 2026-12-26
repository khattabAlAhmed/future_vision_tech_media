import Link from "next/link";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { contactWays, quoteHref } from "../shared/answers-order";
import type { ServicePageProps } from "../types";
import { MachineLive } from "./gate";
import { machineRules } from "./geometry";
import type { StageWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/**
 * The page's first screen (AC-C1): the real title, summary and quote button,
 * and beside them the machine with its first three parts in it.
 */
export function Machine({
  service,
  edition,
  locale,
  contact,
  words,
}: ServicePageProps & { words: StageWords }) {
  const { shell, opensInNewTab } = dictionaryFor(locale).ui;
  return (
    <section aria-labelledby="service-title" className="cs-stage">
      <style>{machineRules()}</style>
      <div className="cs-grid">
        <div className="cs-words">
          <nav aria-label={pathName[locale]} className="cs-path">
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
          <h1 id="service-title">{service.title}</h1>
          {service.summary ? (
            <p className="cs-lead">{service.summary}</p>
          ) : null}
          <Button href={quoteHref(contact, edition)} size="lg">
            {words.quote}
          </Button>
        </div>
        <MachineLive
          locale={locale}
          words={words.machine}
          desk={{
            ...contactWays(contact),
            contactPage: editionPath(edition, "/contact"),
            newTab: opensInNewTab,
          }}
        />
      </div>
    </section>
  );
}
