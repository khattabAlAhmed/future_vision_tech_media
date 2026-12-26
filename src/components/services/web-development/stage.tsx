import { stegaClean } from "next-sanity";
import Link from "next/link";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { getSiteUrl } from "@/lib/site-url";

import type { ServicePageProps } from "../types";
import { quoteHref } from "../shared/answers-order";
import { FirstFront, FrontCopy, Shadow } from "./front";
import { GroundField, Headline, HeadlineField, StageLive } from "./gate";
import { headlineLimit } from "./page-state";
import { turnPictures } from "./pictures";
import { searchData, type SearchData } from "./search-data";
import type { StageWords } from "./words";

/** The path's own name, for a screen reader's list of navigations. */
const pathName: Record<Locale, string> = {
  ar: "مسار الصفحة",
  en: "Path to this page",
};

/** The brand's colours, as the design layer lists them. Checked by a test. */
export const kit = [
  { token: "--color-teal-700", code: "1F5C5A" },
  { token: "--color-turquoise-400", code: "5EC6D0" },
  { token: "--color-amber-400", code: "F2A541" },
  { token: "--color-ink-950", code: "0E1F21" },
  { token: "--color-paper-50", code: "F5F3EF" },
] as const;

/** A copy of one part of the page, laid where the page has it. */
function At({
  part,
  className,
  children,
}: {
  part: "path" | "headline" | "intro" | "action" | "picture";
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div data-at={part} className={className ? `ws-at ${className}` : "ws-at"}>
      {children}
    </div>
  );
}

const Tag = ({ children }: { children: string }) => (
  <bdi dir="ltr" className="ws-tag">
    {children}
  </bdi>
);

/** The real data, one line for each fact, as the page's head holds it. */
function Data({
  lines,
  headline,
}: {
  lines: SearchData["lines"];
  headline: ReactNode;
}) {
  const quoted = (text: ReactNode) => <bdi>&quot;{text}&quot;</bdi>;
  return (
    <code dir="ltr" className="ws-data">
      {"{"}
      {lines.map(({ key, value }, index) => (
        <span key={key}>
          <b>&quot;{key}&quot;</b>:{" "}
          {key === "name"
            ? quoted(headline)
            : typeof value === "string"
              ? quoted(value)
              : value.map((item, at) => (
                  <span key={item} className="contents">
                    {at === 0 ? "[" : ", "}
                    {quoted(item)}
                    {at === value.length - 1 ? "]" : null}
                  </span>
                ))}
          {index < lines.length - 1 ? "," : null}
        </span>
      ))}
      {"}"}
    </code>
  );
}

/**
 * The page's first screen (AC-W1 to AC-W4): the finished page, and behind it
 * the three layers it comes apart into. All of it is here as text; the client
 * part only moves it.
 */
export function Stage({
  service,
  edition,
  locale,
  contact,
  words,
  brandShort,
}: ServicePageProps & { words: StageWords }) {
  const { dir } = editions[edition];
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const title =
    service.bothLanguages?.title[locale] ?? stegaClean(service.title);
  const { search } = words;
  const data = searchData(
    { service, edition },
    title,
    brandShort ?? "",
    getSiteUrl().origin,
    dictionary,
  );
  const headline = <Headline locale={locale}>{service.title}</Headline>;
  const quote = quoteHref(contact, edition);
  const home = ui.shell.home;
  const side = ui.shell.door[service.side].name;
  // A real title may be longer than what a visitor can type.
  const isLong = title.length > headlineLimit;

  return (
    <StageLive
      dir={dir}
      turnSrc={turnPictures[locale].src}
      words={{
        pull: words.pull,
        back: words.back,
        states: words.states,
        all: words.all,
        hint: words.hint,
        layers: words.layers,
      }}
      content={
        <>
          <nav
            aria-label={pathName[locale]}
            data-part="path"
            className="ws-path"
          >
            <ol>
              <li>
                <Link href={editionPath(edition, "")}>{home}</Link>
              </li>
              <li>
                <Link href={editionPath(edition, `/${service.side}`)}>
                  {side}
                </Link>
              </li>
              <li>
                <Link
                  href={editionPath(edition, `/services/${service.slug}`)}
                  aria-current="page"
                >
                  {headline}
                </Link>
              </li>
            </ol>
          </nav>
          <h1
            id="service-title"
            data-part="headline"
            data-long={isLong || undefined}
            className="ws-title font-display font-bold"
          >
            {headline}
          </h1>
          {service.summary ? (
            <p data-part="intro" className="ws-intro">
              {service.summary}
            </p>
          ) : null}
          <div data-part="action" className="ws-action">
            <Button href={quote} size="lg">
              {words.quote}
            </Button>
          </div>
        </>
      }
      picture={
        <>
          <div className="ws-panel web-cut">
            <Shadow />
          </div>
          <div className="ws-emblem">
            <FirstFront alt={search.alt} />
            <span aria-hidden="true" className="ws-turn" />
          </div>
        </>
      }
      design={
        <>
          <div className="ws-grid" />
          <At part="headline" className="ws-spec ws-spec-lines">
            <small dir="ltr">{words.faces.headline}</small>
          </At>
          <At part="intro" className="ws-spec">
            <small dir="ltr">{words.faces.text}</small>
          </At>
          <At part="action" className="ws-fill web-cut" />
          <div dir="ltr" className="ws-kit">
            {kit.map(({ token, code }) => (
              <span key={code}>
                <i style={{ background: `var(${token})` }} />
                {`#${code}`}
              </span>
            ))}
            <b>{words.letters}</b>
          </div>
        </>
      }
      dashboard={
        <>
          <At part="path" className="ws-bar">
            <b className="text-body-lg font-semibold">{words.panel}</b>
            <span>{words.live}</span>
          </At>
          <At part="headline" className="ws-field ws-field-headline">
            <label htmlFor="ws-headline">{words.fields.headline}</label>
            <HeadlineField id="ws-headline" locale={locale} />
          </At>
          {service.summary ? (
            <At part="intro" className="ws-field">
              <span>{words.fields.intro}</span>
              <div className="ws-box">{service.summary}</div>
            </At>
          ) : null}
          <At part="action" className="ws-field">
            <span>{words.fields.button}</span>
            <div className="ws-box">{words.quote}</div>
          </At>
          <At part="picture" className="ws-field ws-field-picture">
            <span>{words.fields.picture}</span>
            <div className="ws-box">
              <FrontCopy />
            </div>
            <GroundField label={words.fields.picture} names={words.grounds} />
          </At>
        </>
      }
      search={
        <>
          <At part="path">
            <code>
              <Tag>{"<nav>"}</Tag> {home} / {side} / {headline}
            </code>
          </At>
          <At part="headline">
            <code className="ws-code-title">
              <Tag>{"<h1>"}</Tag> {headline}
            </code>
          </At>
          {service.summary ? (
            <At part="intro">
              <code>
                <Tag>{"<p>"}</Tag> {service.summary}
              </code>
            </At>
          ) : null}
          <At part="action">
            <code>
              <Tag>{`<a href="${quote}">`}</Tag>
            </code>
          </At>
          <At part="picture" className="ws-deep">
            <div className="ws-result">
              <small>{search.result}</small>
              <cite dir="ltr">{data.address}</cite>
              <strong>
                {data.title ?? headline}
                {data.suffix}
              </strong>
              {data.description ? <p>{data.description}</p> : null}
            </div>
            <div className="ws-alt">
              <small>{search.picture}</small>
              <code>{search.alt}</code>
            </div>
            <div>
              <small>{search.data}</small>
              <Data lines={data.lines} headline={headline} />
            </div>
          </At>
        </>
      }
    />
  );
}
