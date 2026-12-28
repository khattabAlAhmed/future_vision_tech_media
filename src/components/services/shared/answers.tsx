import { Fragment, type ReactNode } from "react";

import { otherServices } from "@/components/worlds/indexes";
import { dictionaryFor } from "@/lib/i18n/dictionary";

import type { ServicePageProps } from "../types";
import {
  answersOf,
  groundsFor,
  type AnswerName,
  type SectionGround,
} from "./answers-order";
import { Compare } from "./compare";
import { Cost } from "./cost";
import { Questions } from "./questions";
import { Quote } from "./quote";
import { Receive } from "./receive";
import { OtherServices, RelatedWork } from "./related";
import type { AnswersWords } from "./words";

/**
 * What a client asks before choosing (spec 0023): the comparison, what they
 * receive, cost and needs, the steps, related work, questions, the quote and
 * the other services. A part with no content is left out, heading included.
 */
export function Answers({
  service,
  contact,
  edition,
  locale,
  words,
  steps,
  elsewhere,
  grounds,
  before,
}: ServicePageProps & {
  words: AnswersWords;
  /** The steps are drawn by each page in its own way. Shown when it has any. */
  steps: (ground: SectionGround) => ReactNode;
  /** Answers the page already shows in a section of its own. */
  elsewhere?: readonly AnswerName[];
  /** The ground of an answer, where this page wants another. */
  grounds?: Partial<Record<AnswerName, SectionGround>>;
  /** The ground of the section above. */
  before: SectionGround;
}) {
  // The message leaves the page, so it never carries a draft's hidden marks.
  const title = service.bothLanguages?.title[locale] ?? service.title;

  const show: Record<AnswerName, (ground: SectionGround) => ReactNode> = {
    compare: (ground) =>
      service.comparison ? (
        <Compare
          comparison={service.comparison}
          ground={ground}
          words={words.compare}
        />
      ) : null,
    receive: (ground) => (
      <Receive
        items={service.deliverables}
        ground={ground}
        words={words.receive}
      />
    ),
    cost: (ground) => (
      <Cost
        factors={service.costFactors}
        needs={service.needs}
        ground={ground}
        words={words.cost}
      />
    ),
    steps,
    work: (ground) => (
      <RelatedWork
        work={service.relatedWork}
        edition={edition}
        ground={ground}
        words={words.work}
      />
    ),
    faq: (ground) => (
      <Questions items={service.faq} ground={ground} words={words.faq} />
    ),
    quote: (ground) => (
      <Quote
        contact={contact}
        message={dictionaryFor(locale).ui.service.cta.message(title)}
        ground={ground}
        words={words.quote}
      />
    ),
    others: (ground) => (
      <OtherServices
        services={otherServices(
          service.doorServices,
          service.slug,
          service.layer,
        )}
        side={service.side}
        edition={edition}
        ground={ground}
        words={words.others}
      />
    ),
  };

  const names = answersOf(service, contact).filter(
    (name) => !elsewhere?.includes(name),
  );
  return groundsFor(names, before, grounds).map(({ name, ground }) => (
    <Fragment key={name}>{show[name](ground)}</Fragment>
  ));
}
