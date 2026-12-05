import { ArrowUpRightIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import { Reveal } from "@/components/motion/reveal";
import { QuoteBlock } from "@/components/service/quote-block";
import {
  doorIcons,
  serviceIndex,
  servicePath,
} from "@/components/shell/header-door";
import { Card } from "@/components/ui/card";
import { Container } from "@/components/ui/container";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Icon } from "@/components/ui/icon";
import { MediaFrame } from "@/components/ui/media-frame";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";
import type { ImageProjection } from "@/sanity/lib/image";

/** The overview paths, one per door (feature 11). */
export const overviewPath: Record<Side, string> = {
  built: "/built",
  seen: "/seen",
};

export const otherSide = (side: Side): Side =>
  side === "built" ? "seen" : "built";

export interface OverviewService {
  slug: string;
  title: string;
  summary: string | null;
  coverImage: ImageProjection | null;
}

export interface DoorOverviewProps {
  side: Side;
  services: readonly OverviewService[];
  /** Both door intros from site settings, so the other door can be named too. */
  intros: Record<Side, string | null | undefined>;
  contact: { whatsapp?: string | null; email?: string | null };
  edition: Edition;
  locale: Locale;
}

/**
 * A door's overview page body (feature 11), pure: the published and the
 * draft branch of DraftSwap render the same markup from their data.
 *
 * - The hero is type only: the door's name at display size, its hint and
 *   intro, and how many services it holds, counted from the list itself.
 *   On a phone the first card's cover can be the LCP, so it loads eagerly
 *   and the first row is never revealed.
 * - Every visible service as an image led card, in dashboard order, on a
 *   staggered two column grid (the second column sits lower).
 * - The other door as one large link, then "request a quote". No price.
 */
export function DoorOverview({
  side,
  services,
  intros,
  contact,
  edition,
  locale,
}: DoorOverviewProps) {
  const { ui } = dictionaryFor(locale);
  const door = ui.shell.door[side];
  const other = otherSide(side);
  const otherDoor = ui.shell.door[other];
  const DoorIcon = doorIcons[side];
  const OtherIcon = doorIcons[other];
  const intro = intros[side] ?? ui.overview.description[side];
  const otherIntro = intros[other] ?? ui.overview.description[other];
  const headingId = `${side}-services`;

  return (
    <>
      <Section door={side} className="relative overflow-hidden pt-16 md:pt-28">
        <DoorIcon
          aria-hidden="true"
          focusable="false"
          weight="thin"
          className="pointer-events-none absolute -end-[4vw] top-1/2 hidden size-[min(40vw,34rem)] -translate-y-1/2 text-highlight opacity-10 lg:block"
        />
        <Container className="relative">
          <div className="flex max-w-4xl flex-col gap-6">
            <Eyebrow>
              <Icon icon={DoorIcon} size="sm" />
              {door.hint}
            </Eyebrow>
            <Heading
              level={1}
              size="display-1"
              className="text-highlight latin:leading-[0.9]"
            >
              {door.name}
            </Heading>
            <Text
              size="body-lg"
              tone="muted"
              className="max-w-(--container-prose)"
            >
              {intro}
            </Text>
            {services.length > 0 ? (
              <p className="mt-4 flex w-fit items-baseline gap-3 border-t border-line-subtle pt-6">
                <span className="sr-only">
                  {ui.overview.count(services.length)}
                </span>
                <span
                  aria-hidden="true"
                  className="font-display text-display-2 leading-none text-ink tabular-nums"
                >
                  {serviceIndex(locale, services.length - 1)}
                </span>
                <span aria-hidden="true" className="text-body text-ink-muted">
                  {ui.overview.countNoun(services.length)}
                </span>
              </p>
            ) : null}
          </div>
        </Container>
      </Section>

      {services.length > 0 ? (
        <Section door={side} aria-labelledby={headingId} className="pt-0">
          <Container>
            <Heading
              level={2}
              size="heading-2"
              id={headingId}
              className="border-t border-line-subtle pt-8"
            >
              {ui.overview.servicesHeading[side]}
            </Heading>
            {/* The first row can be the page's LCP on a phone: it loads
                eagerly and is never revealed (spec 0005, AC-8). */}
            <ol className="mt-12 grid gap-x-10 gap-y-16 md:grid-cols-2 md:pb-28 lg:gap-x-16">
              {services.map((service, index) => {
                const card = (
                  <Card
                    href={servicePath(edition, service.slug)}
                    eyebrow={serviceIndex(locale, index)}
                    title={service.title}
                    media={
                      service.coverImage?.image?.asset ? (
                        <MediaFrame ratio="4/3" facet>
                          <SanityImage
                            image={service.coverImage}
                            ratio="4/3"
                            sizes="(min-width: 88rem) 38rem, (min-width: 48rem) 45vw, 100vw"
                            alt=""
                            lcp={index === 0}
                            className="motion-full:transition-[scale] motion-full:duration-700 motion-full:ease-out motion-full:group-hover:scale-[1.03]"
                          />
                        </MediaFrame>
                      ) : undefined
                    }
                  >
                    {service.summary ? (
                      <p className="max-w-[34rem]">{service.summary}</p>
                    ) : null}
                  </Card>
                );
                const itemClass = "md:even:translate-y-28";
                return index < 2 ? (
                  <li key={service.slug} className={itemClass}>
                    {card}
                  </li>
                ) : (
                  <Reveal key={service.slug} as="li" className={itemClass}>
                    {card}
                  </Reveal>
                );
              })}
            </ol>
          </Container>
        </Section>
      ) : null}

      <Section door={other} aria-labelledby="other-door" spacing="none">
        <Container>
          <Link
            href={editionPath(edition, overviewPath[other])}
            className="group/other relative grid gap-8 border-y border-line-subtle py-12 outline-offset-4 md:py-16 lg:grid-cols-12 lg:items-end"
          >
            <div className="flex flex-col gap-5 lg:col-span-8">
              <Eyebrow>
                <Icon icon={OtherIcon} size="sm" />
                {ui.overview.otherDoor}
              </Eyebrow>
              <h2
                id="other-door"
                className="font-display text-display-2 text-highlight latin:leading-none"
              >
                {otherDoor.name}
              </h2>
              <Text tone="muted" className="max-w-(--container-prose)">
                {otherIntro}
              </Text>
            </div>
            <span className="flex items-center gap-3 font-semibold text-ink lg:col-span-4 lg:justify-end">
              <span className="underline decoration-1 underline-offset-[0.2em] group-hover/other:decoration-2">
                {ui.overview.visit[other]}
              </span>
              <span className="grid size-12 place-items-center rounded-full border border-line transition-colors duration-200 group-hover/other:border-highlight group-hover/other:bg-highlight group-hover/other:text-surface">
                <Icon icon={ArrowUpRightIcon} directional />
              </span>
            </span>
          </Link>
        </Container>
      </Section>

      <QuoteBlock
        title={door.name}
        side={side}
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={{
          ...ui.service.cta,
          message: () => ui.overview.quoteMessage[side],
        }}
      />
    </>
  );
}
