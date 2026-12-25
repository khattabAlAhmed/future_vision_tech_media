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
import { Steps } from "./steps";
import type { WebWords } from "./words";

/**
 * What a client asks before choosing (AC-W13): the comparison, what they
 * receive, cost and needs, the steps, related work, questions, the quote and
 * the other services. A part with no content is left out, heading included.
 */
export function Answers({
  service,
  contact,
  edition,
  locale,
  words,
  before,
}: ServicePageProps & {
  words: Pick<WebWords, AnswerName>;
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
    steps: (ground) => (
      <Steps steps={service.process} ground={ground} words={words.steps} />
    ),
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
        edition={edition}
        ground={ground}
        words={words.others}
      />
    ),
  };

  return groundsFor(answersOf(service, contact), before).map(
    ({ name, ground }) => <Fragment key={name}>{show[name](ground)}</Fragment>,
  );
}
