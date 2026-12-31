import { Fragment, type ReactNode } from "react";
import { stegaClean } from "next-sanity";

import { otherServices } from "@/components/worlds/indexes";
import { dictionaryFor } from "@/lib/i18n/dictionary";

import {
  contactWays,
  groundsFor,
  type SectionGround,
} from "../shared/answers-order";
import { Compare } from "../shared/compare";
import { Cost } from "../shared/cost";
import { Questions } from "../shared/questions";
import { Quote } from "../shared/quote";
import { Receive } from "../shared/receive";
import { OtherServices, RelatedWork } from "../shared/related";
import type { ServicePageProps } from "../types";
import { Details } from "./details";
import { PageShell } from "./gate";
import { Media, playableReel } from "./media";
import { Request } from "./request";
import { Stage } from "./stage";
import { wordsFor } from "./words";

/**
 * The page of every service without one of its own (spec 0023.9), from the
 * dashboard alone. No line here names a service: the object on the stage
 * follows `glyph`, and every part with no content is left out.
 */
export function SharedServicePage(props: ServicePageProps) {
  const { service, contact, edition, locale } = props;
  const { side, comparison, deliverables, body, specs, stills } = service;
  const { costFactors, needs, relatedWork, faq, doorServices } = service;
  const words = wordsFor(locale);
  const { cta, moreServices } = dictionaryFor(locale).ui.service;
  const reel = playableReel(service.reel);
  const others = otherServices(doorServices, service.slug, service.layer);
  const ways = contactWays(contact);
  const canAsk = Boolean(ways.whatsapp ?? ways.email);
  const hasPoints = costFactors.length + needs.length > 0;

  // The sections in order. `request` and `quote` are never both there, and
  // `cost` stands only where nobody can be asked (AC-I13).
  const sections = {
    receive: deliverables.length
      ? (ground) => (
          <Receive items={deliverables} ground={ground} words={words.receive} />
        )
      : null,
    compare: comparison?.rows.length
      ? (ground) => (
          <Compare
            comparison={comparison}
            ground={ground}
            words={{
              title: `${comparison.other} ${words.or} ${comparison.ours}`,
            }}
          />
        )
      : null,
    details:
      body || specs.length
        ? (ground) => (
            <Details
              body={body}
              specs={specs}
              ground={ground}
              words={words.details}
            />
          )
        : null,
    media:
      reel || stills.length
        ? (ground) => (
            <Media
              reel={reel}
              stills={stills}
              locale={locale}
              ground={ground}
              words={words.media}
            />
          )
        : null,
    work: relatedWork.length
      ? (ground) => (
          <RelatedWork
            work={relatedWork}
            edition={edition}
            ground={ground}
            words={words.work}
          />
        )
      : null,
    faq: faq.length
      ? (ground) => <Questions items={faq} ground={ground} words={words.faq} />
      : null,
    request:
      canAsk && hasPoints
        ? (ground) => (
            <Request
              title={service.title}
              factors={costFactors}
              needs={needs}
              ways={ways}
              locale={locale}
              ground={ground}
              words={words.request}
            />
          )
        : null,
    quote:
      canAsk && !hasPoints
        ? (ground) => (
            <Quote
              contact={contact}
              message={cta.message(stegaClean(service.title))}
              ground={ground}
              words={words.quote}
            />
          )
        : null,
    cost:
      !canAsk && hasPoints
        ? (ground) => (
            <Cost
              factors={costFactors}
              needs={needs}
              ground={ground}
              words={words.cost}
            />
          )
        : null,
    others: others.length
      ? (ground) => (
          <OtherServices
            services={others}
            side={side}
            edition={edition}
            ground={ground}
            words={{ title: moreServices[side] }}
          />
        )
      : null,
  } satisfies Record<string, ((ground: SectionGround) => ReactNode) | null>;

  type SectionName = keyof typeof sections;
  const names = (Object.keys(sections) as SectionName[]).filter(
    (name) => sections[name],
  );
  const full: SectionGround = side === "seen" ? "coral" : "amber";
  const grounds = groundsFor(names, "base", {
    compare: "raised",
    request: full,
    quote: full,
  });

  // The key starts the page anew when a visitor goes to another service.
  return (
    <PageShell key={service.slug} side={side}>
      <Stage {...props} words={words.stage} />
      {grounds.map(({ name, ground }) => (
        <Fragment key={name}>{sections[name]?.(ground)}</Fragment>
      ))}
    </PageShell>
  );
}
