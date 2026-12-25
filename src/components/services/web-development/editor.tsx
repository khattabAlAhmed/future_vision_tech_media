import { stegaClean } from "next-sanity";

import { LogoMark } from "@/components/brand/logo-mark";
import { editions, locales, type Locale } from "@/lib/i18n/editions";

import type { ServicePageProps } from "../types";
import { FrontCopy } from "./front";
import { EditorLive, Headline } from "./gate";
import type { EditorWords } from "./words";

/** This page once more, small and in one language, with its real words. */
function SmallPage({
  locale,
  title,
  summary,
  quote,
}: {
  locale: Locale;
  title: string;
  summary: string | null | undefined;
  quote: string;
}) {
  return (
    <div lang={locale} dir={editions[locale].dir} className="ws-page">
      <div aria-hidden="true" className="ws-page-bar">
        <LogoMark />
        <i />
        <i />
        <i />
      </div>
      <div className="ws-page-words">
        <p className="ws-page-title">
          <Headline locale={locale}>{title}</Headline>
        </p>
        {summary?.trim() ? <p>{summary}</p> : null}
        <span>{quote}</span>
      </div>
      <div className="ws-page-picture">
        <FrontCopy />
      </div>
    </div>
  );
}

/** The dashboard to try, beside the page in both languages (AC-W5). */
export function Editor({
  service: { title, summary, bothLanguages },
  locale: own,
  words: { title: heading, text, ...live },
  quote,
}: Pick<ServicePageProps, "service" | "locale"> & {
  words: EditorWords;
  /** The quote button's text, for the small page in each language. */
  quote: Readonly<Record<Locale, string>>;
}) {
  // Without the other language's words there is one small page, never a
  // page with the wrong language on it.
  const shown = bothLanguages ? locales : [own];
  return (
    <section
      aria-labelledby="web-editor"
      className="web-section ws-editor bg-surface-raised"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="web-editor" className="web-h2">
            {heading}
          </h2>
          <p>{text}</p>
        </div>
        <EditorLive locales={shown} words={live}>
          {shown.map((locale) => (
            <SmallPage
              key={locale}
              locale={locale}
              title={bothLanguages?.title[locale] ?? stegaClean(title)}
              summary={
                bothLanguages ? bothLanguages.summary?.[locale] : summary
              }
              quote={quote[locale]}
            />
          ))}
        </EditorLive>
      </div>
    </section>
  );
}
