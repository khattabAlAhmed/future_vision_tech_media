import { ProcessStrip } from "@/components/brand/diagrams/process-strip";
import { ArtTrigger } from "@/components/brand/art/art-trigger";
import Link from "next/link";

import { RichText } from "@/components/content/rich-text";
import { SanityImage } from "@/components/media/sanity-image";
import { VideoPlayer } from "@/components/media/video-player";
import { QuoteBlock } from "@/components/service/quote-block";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { ServiceGlyph } from "@/components/brand/icons/brand-icon";
import { ServiceScene } from "@/components/brand/scenes/service-scene";
import { chapterOf, otherServices } from "../indexes";
import { ServiceFaq, type WorldServicePage } from "../service-parts";
import type { WorldContact } from "../types";
import { workCaption } from "../types";
import { ChapterReel } from "./chapter-reel";
import { Credits } from "./credits";
import { Letterbox } from "./letterbox";
import { ReelButtons } from "./reel-buttons";

const sectionClass = "bg-surface py-section text-ink";

/**
 * The Seen service template (spec 0019.1, AC-D14 to AC-D16): a chapter of
 * the screening room. The hero, the stills and the credits of the steps are
 * pinned dark; every section is left out when empty.
 */
export function SeenService({
  service,
  contact,
  edition,
  locale,
}: {
  service: WorldServicePage;
  contact: WorldContact;
  edition: Edition;
  locale: Locale;
}) {
  const { ui, art } = dictionaryFor(locale);
  const t = ui.worlds.seen;
  const chapter = chapterOf(service.doorServices, service.slug);
  const others = otherServices(service.doorServices, service.slug, null);
  const hrefFor = (slug: string) => editionPath(edition, `/services/${slug}`);

  return (
    <>
      <section
        data-door="seen"
        data-tone="dark"
        aria-labelledby="service-title"
        className="letterbox bg-surface text-ink [--letterbox-bar:1.5rem] md:[--letterbox-bar:3.5rem]"
      >
        <div className="relative isolate">
          {service.coverImage ? (
            <div aria-hidden="true" className="absolute inset-0">
              <SanityImage
                image={service.coverImage}
                ratio="2.39/1"
                sizes="100vw"
                lcp
                alt=""
                className="object-cover"
              />
            </div>
          ) : null}
          {/* The text sits only on this dark layer (AC-D7, AC-D14). */}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-linear-to-t from-(--iris-scrim) from-40% to-transparent md:bg-linear-to-r md:rtl:bg-linear-to-l"
          />
          <Container className="relative flex min-h-[max(70svh,36rem)] flex-col justify-end gap-6 py-10 md:min-h-[min(41.8vw,48rem)]">
            {service.coverImage ? null : (
              // No hero image: the service's lit scene stands in its place,
              // at the inline end, never under the text (spec 0020.2, AC-S4).
              <ServiceScene
                glyph={service.glyph}
                side="seen"
                words={art}
                rendering="lit"
                className="max-w-md self-end md:absolute md:inset-y-0 md:end-0 md:my-auto md:h-fit md:w-[45%] md:max-w-none"
              />
            )}
            <div className="flex max-w-xl flex-col gap-5 md:max-w-[min(40rem,55%)]">
              {chapter ? (
                <p className="flex items-center gap-3 text-caption font-semibold text-highlight tabular-nums">
                  <ServiceGlyph glyph={service.glyph} side="seen" size="sm" />
                  {t.chapter(chapter)}
                </p>
              ) : null}
              <Heading level={1} size="display-2" id="service-title">
                {service.title}
              </Heading>
              {service.summary ? (
                <Text size="body-lg" tone="muted">
                  {service.summary}
                </Text>
              ) : null}
              {service.reel ? (
                <div className="flex max-w-xs flex-col gap-2">
                  <VideoPlayer
                    video={service.reel}
                    mode="dialog"
                    sizes="20rem"
                    locale={locale}
                  />
                  <span className="text-caption font-semibold text-ink">
                    {t.playReel}
                  </span>
                </div>
              ) : null}
            </div>
          </Container>
        </div>
      </section>

      {service.body ? (
        <section
          data-door="seen"
          aria-labelledby="service-overview"
          className={sectionClass}
        >
          <Container width="prose" className="flex flex-col gap-8">
            <Heading level={2} size="heading-1" id="service-overview">
              {t.sections.overview}
            </Heading>
            <RichText value={service.body} />
          </Container>
        </section>
      ) : null}

      {service.stills.length > 0 ? (
        <section
          data-door="seen"
          data-tone="dark"
          aria-labelledby="service-stills"
          className={sectionClass}
        >
          <Container className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <Heading level={2} size="heading-1" id="service-stills">
              {t.sections.stills}
            </Heading>
            <ReelButtons
              reelId="service-stills-reel"
              previous={t.previous}
              next={t.next}
            />
          </Container>
          <ChapterReel
            id="service-stills-reel"
            label={t.sections.stills}
            frames={service.stills.map((still) => ({
              key: still.key,
              image: still,
            }))}
          />
        </section>
      ) : null}

      {service.deliverables.length > 0 ? (
        <section
          data-door="seen"
          aria-labelledby="service-credits"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-12">
            <Heading
              level={2}
              size="heading-1"
              id="service-credits"
              className="text-center"
            >
              {t.sections.credits}
            </Heading>
            <Credits items={service.deliverables} />
          </Container>
        </section>
      ) : null}

      {service.relatedWork.length > 0 ? (
        <section
          data-door="seen"
          aria-labelledby="service-films"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-10">
            <Heading level={2} size="heading-1" id="service-films">
              {t.sections.relatedFilms}
            </Heading>
            <ul className="grid gap-12 md:grid-cols-3">
              {service.relatedWork.map((work) => (
                <li key={work.slug}>
                  <Link
                    href={editionPath(edition, `/work/${work.slug}`)}
                    className="group flex flex-col gap-4 outline-offset-8"
                  >
                    {work.coverImage ? (
                      <Letterbox ratio="16/9">
                        <SanityImage
                          image={work.coverImage}
                          ratio="16/9"
                          sizes="(min-width: 48rem) 30vw, 100vw"
                          alt=""
                        />
                      </Letterbox>
                    ) : null}
                    <h3 className="text-heading-4 font-semibold group-hover:underline">
                      {work.title}
                    </h3>
                    <p className="text-caption font-semibold text-highlight tabular-nums">
                      {workCaption(work)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      {service.process.length > 0 ? (
        <section
          data-door="seen"
          data-tone="dark"
          aria-labelledby="service-steps"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-12">
            <Heading
              level={2}
              size="heading-1"
              id="service-steps"
              className="text-center"
            >
              {t.steps}
            </Heading>
            <ArtTrigger>
              <ProcessStrip
                titles={service.process.map((step) => step.title)}
                rendering="lit"
                rtl={locale === "ar"}
              />
            </ArtTrigger>
            <Credits items={service.process} />
          </Container>
        </section>
      ) : null}

      <ServiceFaq heading={t.sections.faq} items={service.faq} side="seen" />

      <QuoteBlock
        title={service.title}
        side="seen"
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={ui.service.cta}
      />

      {others.length > 0 ? (
        <section
          data-door="seen"
          aria-labelledby="service-others"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-10">
            <Heading level={2} size="heading-1" id="service-others">
              {t.sections.other}
            </Heading>
            <ul className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {others.map((other) => (
                <li key={other.slug}>
                  <Link
                    href={hrefFor(other.slug)}
                    className="group flex flex-col gap-3 outline-offset-8"
                  >
                    {other.coverImage ? (
                      <Letterbox ratio="16/9">
                        <SanityImage
                          image={other.coverImage}
                          ratio="16/9"
                          sizes="(min-width: 64rem) 20vw, (min-width: 40rem) 45vw, 100vw"
                          alt=""
                        />
                      </Letterbox>
                    ) : null}
                    <span className="text-caption font-semibold text-highlight tabular-nums">
                      {t.chapter(
                        chapterOf(service.doorServices, other.slug) ?? "",
                      )}
                    </span>
                    <h3 className="text-heading-4 font-semibold group-hover:underline">
                      {other.title}
                    </h3>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}
    </>
  );
}
