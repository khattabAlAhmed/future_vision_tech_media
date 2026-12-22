import { ProcessStrip } from "@/components/brand/diagrams/process-strip";
import { ArtTrigger } from "@/components/brand/art/art-trigger";
import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import { VideoPlayer } from "@/components/media/video-player";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { twoDigits } from "../indexes";
import type {
  DoorWorld,
  WorldContact,
  WorldService,
  WorldWork,
} from "../types";
import { workCaption } from "../types";
import { WorldClosing } from "../world-closing";
import { ChapterReel } from "./chapter-reel";
import { Credits } from "./credits";
import { Iris } from "./iris";
import { Letterbox } from "./letterbox";
import { ReelButtons } from "./reel-buttons";

export interface SeenOverviewProps {
  services: readonly WorldService[];
  world: DoorWorld;
  contact: WorldContact;
  edition: Edition;
  locale: Locale;
}

/** A work frame with its credits caption (AC-D9). */
function NowShowingFrame({
  work,
  href,
  wide,
}: {
  work: WorldWork;
  href: string;
  wide: boolean;
}) {
  const ratio = wide ? "2.39/1" : "16/9";
  return (
    <Link href={href} className="group flex flex-col gap-4 outline-offset-8">
      {work.coverImage ? (
        <Letterbox ratio={ratio} bar={wide ? "md" : "sm"}>
          <SanityImage
            image={work.coverImage}
            ratio={ratio}
            sizes={
              wide
                ? "(min-width: 88rem) 82rem, 100vw"
                : "(min-width: 88rem) 40rem, (min-width: 48rem) 45vw, 100vw"
            }
            alt=""
          />
        </Letterbox>
      ) : null}
      <span
        className={
          wide ? "flex flex-col gap-1 text-center" : "flex flex-col gap-1"
        }
      >
        <span className="text-heading-4 font-semibold text-ink group-hover:underline">
          {work.title}
        </span>
        <span className="text-caption font-semibold text-highlight tabular-nums">
          {workCaption(work)}
        </span>
      </span>
    </Link>
  );
}

/**
 * The Seen overview, "Screening room" (spec 0019.1, AC-D6 to AC-D10):
 * letterboxed frames, an iris opening on the work, services as chapters
 * and the steps as credits. Pure; the hero, the reel and the credits are
 * pinned dark in both themes. A section whose list is empty is not rendered.
 */
export function SeenOverview({
  services,
  world,
  contact,
  edition,
  locale,
}: SeenOverviewProps) {
  const { ui, art } = dictionaryFor(locale);
  const t = ui.worlds.seen;
  const quoteHref = editionPath(edition, "/contact");
  const [lead, ...rest] = world.work;

  return (
    <>
      <section
        data-door="seen"
        data-tone="dark"
        aria-labelledby="seen-title"
        className="letterbox bg-surface text-ink [--letterbox-bar:1.5rem] md:[--letterbox-bar:3.5rem]"
      >
        <div className="relative isolate min-h-[max(78svh,44rem)] overflow-hidden md:min-h-[min(78svh,52rem)]">
          <Iris image={world.heroImage} open lcp sizes="100vw" />
          <Container className="relative flex min-h-[max(78svh,44rem)] flex-col justify-between gap-10 py-8 md:min-h-[min(78svh,52rem)]">
            <p className="text-caption font-semibold text-ink-muted tabular-nums latin:tracking-[0.12em] latin:uppercase">
              {t.reel}
            </p>
            {/* The text stays on the dark layer, clear of the opening (AC-D7). */}
            <div className="seen-rise flex max-w-xl flex-col gap-6 md:max-w-[min(36rem,50%)]">
              <Heading
                level={1}
                size="display-1"
                id="seen-title"
                className="latin:leading-[0.9]"
              >
                {ui.shell.door.seen.name}
              </Heading>
              <Text size="body-lg" tone="muted">
                {ui.overview.description.seen}
              </Text>
              {world.showreel ? (
                <div className="flex max-w-xs flex-col gap-2">
                  <VideoPlayer
                    video={world.showreel}
                    mode="dialog"
                    sizes="20rem"
                    locale={locale}
                    rendering="lit"
                  />
                  <span className="text-caption font-semibold text-ink">
                    {t.playShowreel}
                  </span>
                </div>
              ) : null}
            </div>
          </Container>
        </div>
      </section>

      {services.length > 0 ? (
        <section
          data-door="seen"
          data-tone="dark"
          aria-labelledby="seen-chapters"
          className="bg-surface py-section text-ink"
        >
          <Container className="mb-10 flex flex-wrap items-end justify-between gap-6">
            <div className="flex max-w-2xl flex-col gap-4">
              <Heading level={2} size="heading-1" id="seen-chapters">
                {t.chapters.heading}
              </Heading>
              <Text tone="muted">{t.chapters.lead}</Text>
            </div>
            <ReelButtons
              reelId="seen-reel"
              previous={t.previous}
              next={t.next}
            />
          </Container>
          <ChapterReel
            id="seen-reel"
            label={t.chapters.heading}
            art={art}
            frames={services.map((service, position) => ({
              key: service.slug,
              image: service.coverImage,
              label: t.chapter(twoDigits(position + 1)),
              title: service.title,
              href: editionPath(edition, `/services/${service.slug}`),
              summary: service.summary,
              glyph: service.glyph,
            }))}
          />
        </section>
      ) : null}

      {lead ? (
        <section
          data-door="seen"
          aria-labelledby="seen-now"
          className="bg-surface py-section text-ink"
        >
          <Container className="flex flex-col gap-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <Heading level={2} size="heading-1" id="seen-now">
                {t.nowShowing}
              </Heading>
              <Link
                href={editionPath(edition, "/work")}
                className="min-h-11 content-center font-semibold text-ink underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
              >
                {ui.worlds.allWork}
              </Link>
            </div>
            <NowShowingFrame
              work={lead}
              href={editionPath(edition, `/work/${lead.slug}`)}
              wide
            />
            {rest.length > 0 ? (
              <ul className="grid gap-12 md:grid-cols-2">
                {rest.map((work) => (
                  <li key={work.slug}>
                    <NowShowingFrame
                      work={work}
                      href={editionPath(edition, `/work/${work.slug}`)}
                      wide={false}
                    />
                  </li>
                ))}
              </ul>
            ) : null}
          </Container>
        </section>
      ) : null}

      {world.process.length > 0 ? (
        <section
          data-door="seen"
          data-tone="dark"
          aria-labelledby="seen-steps"
          className="bg-surface py-section text-ink"
        >
          <Container className="flex flex-col gap-12">
            <Heading
              level={2}
              size="heading-1"
              id="seen-steps"
              className="text-center"
            >
              {t.steps}
            </Heading>
            <ArtTrigger>
              <ProcessStrip
                titles={world.process.map((step) => step.title)}
                rendering="lit"
                rtl={locale === "ar"}
              />
            </ArtTrigger>
            <Credits items={world.process} />
          </Container>
        </section>
      ) : null}

      <WorldClosing
        side="seen"
        id="seen-closing"
        heading={t.closing.heading}
        text={t.closing.text}
        quote={ui.worlds.built.quote}
        quoteHref={quoteHref}
        whatsapp={contact.whatsapp}
        whatsappLabel={ui.shell.contact.whatsapp}
        whatsappMessage={ui.overview.quoteMessage.seen}
      />
    </>
  );
}
