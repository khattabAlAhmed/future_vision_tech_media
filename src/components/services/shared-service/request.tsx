import { stegaClean } from "next-sanity";

import { LogoMark } from "@/components/brand/logo-mark";
import type { ServiceLine } from "@/components/worlds/service-parts";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { Ways } from "../shared/request-links";
import { RequestLive } from "./gate";
import type { RequestLine } from "./request-state";
import type { RequestWords } from "./words";

/** The message leaves the page, so it never carries a draft's hidden marks. */
const linesOf = (items: readonly ServiceLine[]): RequestLine[] =>
  items.map(({ key, text }) => ({ key, text, plain: stegaClean(text) }));

/**
 * The request (AC-I12): each point that affects the cost is a line to write
 * on, each thing we need a box to tick, and beside them the sheet that takes
 * the answers. It stands where the other pages have their quote section.
 */
export function Request({
  title,
  factors,
  needs,
  ways,
  locale,
  ground,
  words,
}: {
  /** The service's title in the page's language. */
  title: string;
  factors: readonly ServiceLine[];
  needs: readonly ServiceLine[];
  ways: Ways;
  locale: Locale;
  ground: SectionGround;
  words: RequestWords;
}) {
  return (
    <AnswerSection
      id="quote"
      labelledBy="web-quote"
      ground={ground}
      className="sv-request"
    >
      <div className="web-head">
        <h2 id="web-quote">{words.title}</h2>
        <p className="sv-live">{words.text}</p>
      </div>
      <RequestLive
        title={stegaClean(title)}
        factors={linesOf(factors)}
        needs={linesOf(needs)}
        ways={ways}
        words={words}
        newTab={dictionaryFor(locale).ui.opensInNewTab}
        mark={<LogoMark className="sv-mark" />}
      />
    </AnswerSection>
  );
}
