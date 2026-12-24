import Link from "next/link";
import { stegaClean } from "next-sanity";

import { BrandIcon } from "@/components/brand/icons/brand-icon";
import { RichText } from "@/components/content/rich-text";
import { SanityImage } from "@/components/media/sanity-image";
import { VideoPlayer } from "@/components/media/video-player";
import { Reveal } from "@/components/motion/reveal";
import { QuoteBlock } from "@/components/service/quote-block";
import { servicePath } from "@/components/shell/header-door";
import { Container } from "@/components/ui/container";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { MediaFrame } from "@/components/ui/media-frame";
import { Section } from "@/components/ui/section";
import { Tag } from "@/components/ui/tag";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";
import type { WorkPageQueryResult } from "@/sanity/types";

import { workPath } from "./work-card";
import type { readDraftWork } from "./work-data";

/** A case study, published or the editor's draft (stega encoded). */
export type CaseStudyData =
  | NonNullable<WorkPageQueryResult>
  | NonNullable<Awaited<ReturnType<typeof readDraftWork>>>;

type Contact = { whatsapp?: string | null; email?: string | null };

const isSide = (value: unknown): value is Side =>
  value === "built" || value === "seen";

/** The sides a case study covers, clean of stega, in a fixed order. */
export function sidesOf(work: Pick<CaseStudyData, "sides">): Side[] {
  const sides = new Set((work.sides ?? []).map((side) => stegaClean(side)));
  return (["built", "seen"] as const).filter((side) => sides.has(side));
}

function StoryPart({
  id,
  heading,
  value,
}: {
  id: string;
  heading: string;
  value: CaseStudyData["challenge"];
}) {
  if (!value?.length) return null;
  return (
    <section
      aria-labelledby={id}
      className="grid gap-6 split:grid-cols-12 split:gap-16"
    >
      <h2
        id={id}
        className="font-display text-heading-2 text-highlight split:col-span-4 split:pt-1"
      >
        {heading}
      </h2>
      <div className="split:col-span-8">
        <RichText value={value} />
      </div>
    </section>
  );
}

/**
 * One case study (spec 0013, AC-3), pure: the published and the draft
 * branch of DraftSwap render the same markup from their data.
 *
 * - The hero: title, summary and the facts (client, year, sectors, sides),
 *   then the cover as the page's one LCP image, or the hero video.
 * - The story in a reading column, the metrics as a large stat row after
 *   the result, the gallery at full width (lazy), the services behind it.
 * - The next case study, then "request a quote" naming the project.
 */
export function CaseStudy({
  work,
  contact,
  edition,
  locale,
}: {
  work: CaseStudyData;
  contact: Contact;
  edition: Edition;
  locale: Locale;
}) {
  const { ui } = dictionaryFor(locale);
  const text = ui.work.caseStudy;
  const title = work.title ?? "";
  const sides = sidesOf(work);
  const door: Side = sides[0] ?? "built";
  const sectors = (work.sectors ?? []).filter((sector) => sector.title);
  const metrics = (work.metrics ?? []).filter(
    (metric) => metric.value?.trim() && metric.label?.trim(),
  );
  const services = (work.services ?? []).filter(
    (service) => service.slug && service.title,
  );
  const gallery = work.gallery ?? [];
  const next = work.next?.slug && work.next.title ? work.next : null;
  const facts = [
    work.client?.name ? { label: text.client, value: work.client.name } : null,
    work.year ? { label: text.year, value: String(work.year) } : null,
    sectors.length > 0
      ? {
          label: text.sectors,
          value: sectors
            .map((s) => s.title)
            .join(locale === "ar" ? "، " : ", "),
        }
      : null,
  ].filter((fact) => fact !== null);
  const hasVideo = Boolean(work.heroVideo?.url);

  return (
    <>
      <Section door={door} className="pt-16 md:pt-24">
        <Container className="@container/split flex flex-col gap-12 md:gap-16">
          <div className="grid gap-10 split:grid-cols-12 split:items-end split:gap-16">
            <div className="flex flex-col gap-6 split:col-span-8">
              <Eyebrow>
                <Link
                  href={editionPath(edition, "/work")}
                  className="underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
                >
                  {ui.work.title}
                </Link>
              </Eyebrow>
              <Heading
                level={1}
                size="display-1"
                className="latin:leading-[0.92]"
              >
                {title}
              </Heading>
              {work.summary ? (
                <Text
                  size="body-lg"
                  tone="muted"
                  className="max-w-(--container-prose)"
                >
                  {work.summary}
                </Text>
              ) : null}
            </div>
            <div className="flex flex-col gap-6 split:col-span-4">
              {facts.length > 0 ? (
                <dl className="grid grid-cols-2 gap-x-8 gap-y-5 border-t border-line-subtle pt-6">
                  {facts.map((fact) => (
                    <div key={fact.label} className="flex flex-col gap-1">
                      <dt className="text-caption text-ink-muted">
                        {fact.label}
                      </dt>
                      <dd className="text-body font-semibold text-ink">
                        {fact.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : null}
              {sides.length > 0 ? (
                <ul className="flex flex-wrap gap-2">
                  {sides.map((side) => (
                    <li key={side}>
                      <Tag tone={side}>{ui.side[side]}</Tag>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          </div>
          {hasVideo ? (
            <VideoPlayer
              video={work.heroVideo}
              ratio="16/9"
              sizes="(min-width: 88rem) 82rem, 100vw"
              locale={locale}
              facet
            />
          ) : work.coverImage?.image?.asset ? (
            <MediaFrame ratio="16/9" facet>
              <SanityImage
                image={work.coverImage}
                ratio="16/9"
                sizes="(min-width: 88rem) 82rem, 100vw"
                lcp
              />
            </MediaFrame>
          ) : null}
        </Container>
      </Section>

      <Section door={door}>
        <Container className="@container/split flex flex-col gap-16 md:gap-24">
          <StoryPart
            id="work-challenge"
            heading={text.challenge}
            value={work.challenge}
          />
          <StoryPart
            id="work-approach"
            heading={text.approach}
            value={work.approach}
          />
          <StoryPart
            id="work-result"
            heading={text.result}
            value={work.result}
          />
          {metrics.length > 0 ? (
            <section
              aria-labelledby="work-metrics"
              className="flex flex-col gap-10"
            >
              <h2
                id="work-metrics"
                className="text-caption tracking-wide text-ink-muted uppercase"
              >
                {text.metrics}
              </h2>
              <dl className="grid gap-x-10 gap-y-12 border-t border-line-subtle pt-10 sm:grid-cols-2 lg:grid-cols-3">
                {metrics.map((metric) => (
                  <div
                    key={metric._key}
                    className="flex flex-col-reverse gap-3"
                  >
                    <dt className="max-w-[18rem] text-body text-ink-muted">
                      {metric.label}
                    </dt>
                    <dd className="font-display text-display-2 leading-none text-highlight tabular-nums">
                      {/* Isolated LTR, so "+40%" keeps its sign in RTL. */}
                      <span dir="ltr">{metric.value}</span>
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
        </Container>
      </Section>

      {gallery.length > 0 ? (
        <Section door={door} aria-labelledby="work-gallery" className="pt-0">
          <Container>
            <h2 id="work-gallery" className="sr-only">
              {text.gallery}
            </h2>
            <ul className="grid gap-6 md:grid-cols-2 md:gap-10">
              {gallery.map((item, index) => {
                const wide = gallery.length % 2 === 1 && index === 0;
                const ratio = wide ? "16/9" : "4/3";
                const sizes = wide
                  ? "(min-width: 88rem) 82rem, 100vw"
                  : "(min-width: 88rem) 40rem, (min-width: 48rem) 46vw, 100vw";
                return (
                  <Reveal
                    key={item._key}
                    as="li"
                    className={wide ? "md:col-span-2" : undefined}
                  >
                    {item._type === "youtubeVideo" ? (
                      <VideoPlayer
                        video={item}
                        ratio="16/9"
                        mode="dialog"
                        sizes={sizes}
                        locale={locale}
                      />
                    ) : item.image?.asset ? (
                      <MediaFrame ratio={ratio}>
                        <SanityImage image={item} ratio={ratio} sizes={sizes} />
                      </MediaFrame>
                    ) : null}
                  </Reveal>
                );
              })}
            </ul>
          </Container>
        </Section>
      ) : null}

      {services.length > 0 ? (
        <Section door={door} aria-labelledby="work-services" className="pt-0">
          <Container>
            <h2
              id="work-services"
              className="border-t border-line-subtle pt-8 font-display text-heading-2"
            >
              {text.services}
            </h2>
            <ul className="mt-8 flex flex-col">
              {services.map((service) => {
                const cleanSide = stegaClean(service.side);
                const side = isSide(cleanSide) ? cleanSide : null;
                return (
                  <li
                    key={service.slug}
                    className="@container border-b border-line-subtle"
                  >
                    <Link
                      href={servicePath(
                        edition,
                        stegaClean(service.slug) ?? "",
                      )}
                      className="group/service flex min-h-16 items-center justify-between gap-6 py-5 outline-offset-4"
                    >
                      <span className="flex min-w-0 items-center gap-4 @max-[14rem]:flex-wrap">
                        <span className="min-w-0 font-display text-heading-3 text-ink group-hover/service:text-highlight">
                          {service.title}
                        </span>
                        {side ? <Tag tone={side}>{ui.side[side]}</Tag> : null}
                      </span>
                      <BrandIcon name="arrow-out" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </Container>
        </Section>
      ) : null}

      {next ? (
        <Section door={door} aria-labelledby="work-next" spacing="none">
          <Container>
            <Link
              href={editionPath(edition, workPath(stegaClean(next.slug) ?? ""))}
              className="group/next grid grid-cols-1 gap-8 border-y border-line-subtle py-12 outline-offset-4 md:grid-cols-12 md:items-center md:gap-x-fit-md-8 md:py-16"
            >
              <div className="flex flex-col gap-4 md:col-span-7">
                <Eyebrow>{text.next}</Eyebrow>
                <h2
                  id="work-next"
                  className="font-display text-display-2 text-ink group-hover/next:text-highlight latin:leading-none"
                >
                  {next.title}
                </h2>
              </div>
              {next.coverImage?.image?.asset ? (
                <div className="md:col-span-5">
                  <MediaFrame ratio="16/9" facet>
                    <SanityImage
                      image={next.coverImage}
                      ratio="16/9"
                      sizes="(min-width: 48rem) 34vw, 100vw"
                      alt=""
                      className="motion-full:transition-[scale] motion-full:duration-700 motion-full:ease-out motion-full:group-hover/next:scale-[1.03]"
                    />
                  </MediaFrame>
                </div>
              ) : null}
            </Link>
          </Container>
        </Section>
      ) : null}

      <QuoteBlock
        title={title}
        side={door}
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={{ ...ui.service.cta, message: text.quoteMessage }}
      />
    </>
  );
}
