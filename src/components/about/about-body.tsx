import { toPlainText, type PortableTextBlock } from "next-sanity";

import { RichText } from "@/components/content/rich-text";
import { SanityImage } from "@/components/media/sanity-image";
import { Reveal } from "@/components/motion/reveal";
import { QuoteBlock } from "@/components/service/quote-block";
import { Container } from "@/components/ui/container";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { MediaFrame } from "@/components/ui/media-frame";
import { Section } from "@/components/ui/section";
import { StatRow } from "@/components/ui/stat-row";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/editions";
import { buildStats } from "@/lib/stats";
import type { AboutPageQueryResult } from "@/sanity/types";

import type { readDraftAbout } from "./about-data";

/** The About page data, published or the editor's draft (stega encoded). */
export type AboutData =
  AboutPageQueryResult | Awaited<ReturnType<typeof readDraftAbout>>;

type Contact = { whatsapp?: string | null; email?: string | null };

type Block = { _type: string; _key?: string; style?: string };

/**
 * The story's lead: its first paragraph as plain text, when the story opens
 * with one; the rest follows as rich text.
 */
export function splitStory(story: readonly Block[] | null | undefined): {
  lead: string | null;
  rest: readonly Block[];
} {
  const blocks = story ?? [];
  const [first, ...rest] = blocks;
  if (first?._type === "block" && (first.style ?? "normal") === "normal") {
    const lead = toPlainText([first as PortableTextBlock]).trim();
    if (lead) return { lead, rest };
  }
  return { lead: null, rest: blocks };
}

const filled = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim() !== "";

/**
 * The About page body (spec 0014), pure: the published and the draft branch
 * of DraftSwap render the same markup from their data.
 *
 * - A type led hero: "since <year>", the title, the story's lead.
 * - The rest of the story beside the shared numbers.
 * - How we work as a numbered, ruled list; the team as portraits; the
 *   commitments as large faceted cards; then "request a quote".
 */
export function AboutBody({
  data,
  contact,
  locale,
}: {
  data: AboutData;
  contact: Contact;
  locale: Locale;
}) {
  const { ui } = dictionaryFor(locale);
  const text = ui.about;
  const about = data.about;
  const { lead, rest } = splitStory(about?.story);
  const stats = buildStats(about?.stats);
  const process = (about?.process ?? []).filter(
    (step) => filled(step.title) && filled(step.text),
  );
  const commitments = (about?.commitments ?? []).filter(
    (item) => filled(item.title) && filled(item.text),
  );
  const team = data.team.filter(
    (member) => filled(member.name) && member.photo?.image?.asset,
  );

  return (
    <>
      <Section className="pt-16 md:pt-28">
        <Container className="flex flex-col gap-6">
          {about?.foundedYear ? (
            <Eyebrow>{text.since(about.foundedYear)}</Eyebrow>
          ) : null}
          <Heading level={1} size="display-1" className="latin:leading-[0.9]">
            {text.title}
          </Heading>
          {lead ? (
            <p className="max-w-[52rem] font-display text-heading-2 text-ink-muted">
              {lead}
            </p>
          ) : null}
        </Container>
      </Section>

      {rest.length > 0 || stats ? (
        <Section aria-labelledby="about-story" className="pt-0">
          <Container>
            <div className="grid gap-12 border-t border-line-subtle pt-10 lg:grid-cols-12 lg:gap-x-fit-lg-16 lg:gap-y-16">
              <div className="flex flex-col gap-6 lg:col-span-7">
                <h2
                  id="about-story"
                  className="text-caption tracking-wide text-ink-muted uppercase"
                >
                  {text.story}
                </h2>
                {rest.length > 0 ? <RichText value={rest} /> : null}
              </div>
              {stats ? (
                <div className="flex flex-col gap-6 lg:col-span-5">
                  <h2 className="text-caption tracking-wide text-ink-muted uppercase">
                    {text.numbers}
                  </h2>
                  <StatRow
                    stats={stats}
                    locale={locale}
                    className="sm:grid-cols-1"
                  />
                </div>
              ) : null}
            </div>
          </Container>
        </Section>
      ) : null}

      {process.length > 0 ? (
        <Section door="built" aria-labelledby="about-process">
          <Container>
            <Heading
              level={2}
              size="display-2"
              id="about-process"
              className="max-w-3xl"
            >
              {text.process}
            </Heading>
            <ol className="mt-12 flex flex-col">
              {process.map((step, index) => (
                <Reveal
                  key={step._key}
                  as="li"
                  className="grid gap-4 border-t border-line-subtle py-8 md:grid-cols-12 md:gap-x-fit-md-10 md:gap-y-10 md:py-10"
                >
                  <span
                    aria-hidden="true"
                    className="font-display text-heading-2 text-highlight tabular-nums md:col-span-2"
                  >
                    {formatNumber(locale, index + 1).padStart(
                      2,
                      formatNumber(locale, 0),
                    )}
                  </span>
                  <h3 className="font-display text-heading-2 text-ink md:col-span-4">
                    {step.title}
                  </h3>
                  <Text tone="muted" className="md:col-span-6">
                    {step.text}
                  </Text>
                </Reveal>
              ))}
            </ol>
          </Container>
        </Section>
      ) : null}

      {team.length > 0 ? (
        <Section aria-labelledby="about-team">
          <Container>
            <Heading level={2} size="display-2" id="about-team">
              {text.team}
            </Heading>
            <ul className="mt-12 grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:grid-cols-4">
              {team.map((member) => (
                <Reveal
                  key={member._id}
                  as="li"
                  className="flex flex-col gap-4"
                >
                  {member.photo ? (
                    <MediaFrame ratio="3/4" facet>
                      <SanityImage
                        image={member.photo}
                        ratio="3/4"
                        sizes="(min-width: 64rem) 20rem, (min-width: 40rem) 45vw, 100vw"
                      />
                    </MediaFrame>
                  ) : null}
                  <div className="flex flex-col gap-1">
                    <h3 className="font-display text-heading-3 text-ink">
                      {member.name}
                    </h3>
                    {member.role ? (
                      <p className="text-small text-highlight">{member.role}</p>
                    ) : null}
                  </div>
                  {member.bio ? (
                    <Text size="small" tone="muted">
                      {member.bio}
                    </Text>
                  ) : null}
                </Reveal>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {commitments.length > 0 ? (
        <Section door="seen" aria-labelledby="about-commitments">
          <Container>
            <div className="flex max-w-3xl flex-col gap-4">
              <Heading level={2} size="display-2" id="about-commitments">
                {text.commitments}
              </Heading>
              <Text size="body-lg" tone="muted">
                {text.commitmentsIntro}
              </Text>
            </div>
            <ul className="mt-12 grid gap-6 md:grid-cols-2">
              {commitments.map((item) => (
                <Reveal
                  key={item._key}
                  as="li"
                  className="facet facet-lg relative flex min-w-0 flex-col gap-4 p-8 [--facet-border:var(--line)] md:p-10"
                >
                  <FacetLayer />
                  {filled(item.value) ? (
                    <span className="font-display text-display-2 leading-none text-highlight">
                      <bdi dir="ltr">{item.value}</bdi>
                    </span>
                  ) : null}
                  <h3 className="font-display text-heading-2 wrap-anywhere text-ink">
                    {item.title}
                  </h3>
                  <Text tone="muted">{item.text}</Text>
                </Reveal>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      <QuoteBlock
        title={text.title}
        side="built"
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={{ ...ui.service.cta, message: () => text.quoteMessage }}
      />
    </>
  );
}
