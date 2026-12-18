import { ArrowUpRightIcon, QuotesIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { VHero } from "@/components/hero/v-hero";
import { AmbientVideo } from "@/components/media/ambient-video";
import { VideoPlayer } from "@/components/media/video-player";
import { Reveal } from "@/components/motion/reveal";
import { overviewPath } from "@/components/overview/overview-path";
import { QuoteBlock } from "@/components/service/quote-block";
import { doorIcons, servicePath } from "@/components/shell/header-door";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { Section } from "@/components/ui/section";
import { StatRow } from "@/components/ui/stat-row";
import { Tag } from "@/components/ui/tag";
import { Text } from "@/components/ui/text";
import { WorkCard, type WorkItem } from "@/components/work/work-card";
import { DoorPanelWorld } from "@/components/worlds/door-panel-world";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";
import { buildStats } from "@/lib/stats";
import type { ImageProjection } from "@/sanity/lib/image";
import type { getSiteSettings } from "@/sanity/lib/site-settings";

type Settings = Awaited<ReturnType<typeof getSiteSettings>>;

export interface HomeService {
  slug: string;
  side: Side;
  title: string;
}

export interface HomeTestimonial {
  id: string;
  quote: string;
  isTranslated: boolean;
  personName: string;
  personRole: string | null;
  clientName: string | null;
}

export interface HomeData {
  settings: Settings;
  services: HomeService[];
  work: WorkItem[];
  testimonials: HomeTestimonial[];
  /** Spec 0018: the invite to the Gulf clients page, on /sa only. */
  gulfInvite: { intro: string } | null;
  /** Spec 0019.1, AC-D17: the Seen panel's still; null shows the drawn eye. */
  seenHeroImage: ImageProjection | null;
}

const sides = ["built", "seen"] as const;

/**
 * The home page body (spec 0015), pure: the published and the draft branch
 * of DraftSwap render the same markup from their data. Every block below
 * the hero is left out when the dashboard gives it nothing.
 */
export function HomeBody({
  data,
  edition,
  locale,
}: {
  data: HomeData;
  edition: Edition;
  locale: Locale;
}) {
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const { settings, services, work, testimonials, gulfInvite, seenHeroImage } =
    data;
  const numbers = buildStats(settings?.stats);
  const title = settings?.headline ?? settings?.brandShort;
  const clip = settings?.heroClip?.poster?.image?.asset
    ? settings.heroClip
    : null;
  const showreel = settings?.showreel?.url ? settings.showreel : null;

  return (
    <>
      <Section spacing="none" className="relative">
        <VHero
          className="flex min-h-[min(92svh,60rem)] flex-col"
          markClassName="bottom-auto h-[min(54svh,30rem)] lg:start-[48%] lg:bottom-0 lg:h-auto"
          poster={
            <div className="relative">
              {clip ? (
                <AmbientVideo
                  clip={clip}
                  ratio="16/9"
                  sizes="100vw"
                  lcp
                  locale={locale}
                  className="size-full"
                />
              ) : (
                <div className="size-full bg-[radial-gradient(ellipse_at_72%_32%,color-mix(in_oklab,var(--highlight)_26%,transparent),transparent_62%),radial-gradient(ellipse_at_92%_92%,color-mix(in_oklab,var(--accent)_16%,transparent),transparent_55%)]" />
              )}
              <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-surface via-surface/70 to-surface/10" />
            </div>
          }
        >
          {/* Anchored from the top, so a font swap that changes the text's
              height never moves the headline (no layout shift). */}
          <Container className="pt-[min(54svh,30rem)] pb-14 md:pb-20 lg:pt-[max(9rem,22svh)]">
            <div className="pointer-events-auto flex max-w-5xl flex-col gap-8 lg:max-w-[48%]">
              {settings?.tagline ? (
                <Eyebrow className="-mb-4">{settings.tagline}</Eyebrow>
              ) : null}
              {title ? (
                <Heading
                  level={1}
                  size="display-1"
                  className="latin:leading-[0.92]"
                >
                  {title}
                </Heading>
              ) : null}
              {settings?.supportingLine ? (
                <Text
                  size="body-lg"
                  tone="muted"
                  className="max-w-(--container-prose)"
                >
                  {settings.supportingLine}
                </Text>
              ) : null}
              <div className="flex flex-wrap gap-3">
                {sides.map((side, index) => (
                  <Button
                    key={side}
                    href={editionPath(edition, overviewPath[side])}
                    variant={index === 0 ? "primary" : "secondary"}
                  >
                    {ui.overview.visit[side]}
                  </Button>
                ))}
              </div>
              {numbers ? (
                <Text size="small" tone="muted">
                  {dictionary.proofLine(numbers)}
                </Text>
              ) : null}
            </div>
          </Container>
        </VHero>
      </Section>

      {numbers ? (
        <Section spacing="none" className="py-12 md:py-16">
          <Container>
            <Reveal>
              <StatRow stats={numbers} locale={locale} />
            </Reveal>
          </Container>
        </Section>
      ) : null}

      <Section aria-labelledby="home-doors">
        <Container>
          <Heading level={2} size="display-2" id="home-doors">
            {ui.home.doors}
          </Heading>
          <div className="mt-12 grid gap-6 lg:grid-cols-2">
            {sides.map((side) => {
              const door = ui.shell.door[side];
              const DoorIcon = doorIcons[side];
              const list = services.filter((service) => service.side === side);
              const intro = settings?.doors?.[side];
              return (
                <Reveal
                  key={side}
                  className="door-world facet facet-lg relative flex min-w-0 flex-col gap-8 p-8 [--facet-border:var(--line)] md:p-12"
                >
                  <div data-door={side} className="contents">
                    <FacetLayer />
                    <DoorPanelWorld
                      side={side}
                      image={side === "seen" ? seenHeroImage : null}
                    />
                    <div className="flex flex-col gap-4">
                      <Eyebrow>
                        <Icon icon={DoorIcon} size="sm" />
                        {door.hint}
                      </Eyebrow>
                      <h3 className="font-display text-display-2 text-highlight latin:leading-none">
                        {door.name}
                      </h3>
                      {intro ? <Text tone="muted">{intro}</Text> : null}
                    </div>
                    {list.length > 0 ? (
                      <ul
                        aria-label={ui.home.doorServices(door.name)}
                        className="flex flex-wrap gap-2"
                      >
                        {list.map((service) => (
                          <li key={service.slug}>
                            <Link
                              href={servicePath(edition, service.slug)}
                              className="inline-flex min-h-11 max-w-full items-center rounded-full border border-line px-4 py-2 text-small wrap-anywhere text-ink transition-colors duration-200 hover:border-highlight hover:text-highlight"
                            >
                              {service.title}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    ) : null}
                    <Link
                      href={editionPath(edition, overviewPath[side])}
                      className="group/door mt-auto flex items-center gap-3 font-semibold text-ink"
                    >
                      <span className="underline decoration-1 underline-offset-[0.2em] group-hover/door:decoration-2">
                        {ui.overview.visit[side]}
                      </span>
                      <span className="grid size-11 place-items-center rounded-full border border-line transition-colors duration-200 group-hover/door:border-highlight group-hover/door:bg-highlight group-hover/door:text-surface">
                        <Icon icon={ArrowUpRightIcon} directional />
                      </span>
                    </Link>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </Container>
      </Section>

      {work.length > 0 ? (
        <Section aria-labelledby="home-work" className="pt-0">
          <Container>
            <div className="flex flex-wrap items-end justify-between gap-6 border-t border-line-subtle pt-10">
              <Heading
                level={2}
                size="display-2"
                id="home-work"
                className="min-w-0"
              >
                {ui.home.work}
              </Heading>
              <Link
                href={editionPath(edition, "/work")}
                className="font-semibold text-link underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
              >
                {ui.home.allWork}
              </Link>
            </div>
            <ul className="mt-12 grid gap-x-10 gap-y-16 md:grid-cols-2 lg:gap-x-16">
              {work.map((item, index) => (
                <Reveal
                  key={item.slug}
                  as="li"
                  className={index === 0 ? "md:col-span-2" : undefined}
                >
                  <WorkCard
                    item={item}
                    edition={edition}
                    locale={locale}
                    featured={index === 0}
                    headingLevel={3}
                  />
                </Reveal>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {showreel ? (
        <Section aria-labelledby="home-showreel" className="pt-0">
          <Container className="flex flex-col gap-10">
            <Heading level={2} size="display-2" id="home-showreel">
              {ui.home.showreel}
            </Heading>
            <VideoPlayer
              video={showreel}
              ratio="16/9"
              mode="dialog"
              sizes="(min-width: 88rem) 82rem, 100vw"
              locale={locale}
              facet
            />
          </Container>
        </Section>
      ) : null}

      {testimonials.length > 0 ? (
        <Section aria-labelledby="home-testimonials" door="seen">
          <Container>
            <Heading level={2} size="display-2" id="home-testimonials">
              {ui.home.testimonials}
            </Heading>
            <ul className="mt-12 grid gap-6 lg:grid-cols-3">
              {testimonials.map((item) => (
                <Reveal
                  key={item.id}
                  as="li"
                  className="facet facet-lg relative flex min-w-0 flex-col gap-8 p-8 [--facet-border:var(--line)]"
                >
                  <FacetLayer />
                  <figure className="flex h-full flex-col gap-8">
                    <Icon
                      icon={QuotesIcon}
                      size="lg"
                      className="text-highlight"
                    />
                    <blockquote className="font-display text-heading-3 text-ink">
                      <p>{item.quote}</p>
                    </blockquote>
                    <figcaption className="mt-auto flex flex-col gap-1 border-t border-line-subtle pt-5">
                      <span className="font-semibold text-ink">
                        {item.personName}
                      </span>
                      {item.personRole || item.clientName ? (
                        <span className="text-small text-ink-muted">
                          {[item.personRole, item.clientName]
                            .filter(Boolean)
                            .join(locale === "ar" ? "، " : ", ")}
                        </span>
                      ) : null}
                      {item.isTranslated ? (
                        <Tag className="mt-2 w-fit">
                          {ui.service.translated}
                        </Tag>
                      ) : null}
                    </figcaption>
                  </figure>
                </Reveal>
              ))}
            </ul>
          </Container>
        </Section>
      ) : null}

      {gulfInvite ? (
        <Section door="seen" aria-labelledby="home-gulf">
          <Container>
            <Reveal className="facet facet-lg relative grid min-w-0 gap-8 p-8 [--facet-border:var(--line)] md:p-12 lg:grid-cols-12 lg:items-end">
              <FacetLayer />
              <div className="flex min-w-0 flex-col gap-6 lg:col-span-8">
                <Heading level={2} size="display-2" id="home-gulf">
                  {ui.gulf.invite.heading}
                </Heading>
                <Text size="body-lg" tone="muted">
                  {gulfInvite.intro}
                </Text>
              </div>
              <div className="lg:col-span-4 lg:justify-self-end">
                <Button
                  href={editionPath(edition, "/gulf-clients")}
                  variant="secondary"
                  iconPosition="end"
                >
                  {ui.gulf.invite.link}
                </Button>
              </div>
            </Reveal>
          </Container>
        </Section>
      ) : null}

      <QuoteBlock
        title={title ?? ""}
        side="built"
        whatsapp={settings?.whatsapp}
        email={settings?.email}
        text={{ ...ui.service.cta, message: () => ui.home.quoteMessage }}
      />
    </>
  );
}
