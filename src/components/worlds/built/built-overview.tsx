import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { BuiltEmblem } from "@/components/brand/emblems/built-emblem";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { builtSystem } from "../indexes";
import type { DoorWorld, WorldContact, WorldService } from "../types";
import { workCaption } from "../types";
import { WorldClosing } from "../world-closing";
import { AsideIndex } from "./aside-index";
import { BuiltSteps } from "./built-steps";
import { CropPlate } from "./crop-plate";
import { LayerGrid } from "./layer-grid";
import { MeasuredRule } from "./measured-rule";
import { Ruler } from "./ruler";
import { TitleBlock } from "./title-block";

export interface BuiltOverviewProps {
  services: readonly WorldService[];
  world: DoorWorld;
  contact: WorldContact;
  brandShort: string | null | undefined;
  city: string | null | undefined;
  edition: Edition;
  locale: Locale;
}

/**
 * The Built overview, "Live schematic" (spec 0019.1, AC-D1 to AC-D5): a
 * working engineering drawing. Pure, so the published and the draft branch
 * of DraftSwap render the same markup. A section whose list is empty is
 * not rendered.
 */
export function BuiltOverview({
  services,
  world,
  contact,
  brandShort,
  city,
  edition,
  locale,
}: BuiltOverviewProps) {
  const { ui, art } = dictionaryFor(locale);
  const t = ui.worlds.built;
  const door = ui.shell.door.built.name;
  const rows = builtSystem(services);
  const quoteHref = editionPath(edition, "/contact");
  const hrefFor = (slug: string) => editionPath(edition, `/services/${slug}`);

  return (
    <>
      <section
        data-door="built"
        aria-labelledby="built-title"
        className="measured-grid relative bg-surface text-ink"
      >
        <Ruler />
        <Container className="flex flex-col gap-10 pt-6 pb-section">
          <p className="flex flex-wrap justify-between gap-3 text-caption text-(--drawing-label)">
            <span className="label-mono">{t.sheet}</span>
            <span className="label-mono">{t.studioLine}</span>
          </p>
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-x-fit-lg-12">
            <div className="flex flex-col gap-6 lg:col-span-6">
              <Heading
                level={1}
                size="display-1"
                id="built-title"
                className="latin:leading-[0.9]"
              >
                {door}
              </Heading>
              <MeasuredRule label={t.motto} className="max-w-md" />
              <Text
                size="body-lg"
                tone="muted"
                className="max-w-(--container-prose)"
              >
                {ui.overview.description.built}
              </Text>
              <div className="flex flex-wrap items-center gap-6">
                <Button href={quoteHref} size="lg">
                  {t.quote}
                </Button>
                {rows.length > 0 ? (
                  <Link
                    href="#system"
                    className="min-h-11 content-center font-semibold text-ink underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
                  >
                    {t.seeSystem}
                  </Link>
                ) : null}
              </div>
            </div>
            <div className="lg:col-span-6">
              <ArtTrigger className="mx-auto max-w-xl">
                <BuiltEmblem words={art} />
              </ArtTrigger>
            </div>
          </div>
        </Container>
      </section>

      {rows.length > 0 ? (
        <section
          id="system"
          data-door="built"
          aria-labelledby="built-system"
          className="border-t border-line-subtle bg-surface py-section text-ink"
        >
          <Container className="flex flex-col gap-12">
            <div className="grid gap-6 lg:grid-cols-12 lg:gap-x-fit-lg-6">
              <div className="lg:col-span-3">
                <AsideIndex index="02" name={t.system.name} />
              </div>
              <div className="flex flex-col gap-4 lg:col-span-9">
                <Heading level={2} size="heading-1" id="built-system">
                  {t.system.heading}
                </Heading>
                <Text tone="muted" className="max-w-(--container-prose)">
                  {t.system.lead}
                </Text>
              </div>
            </div>
            <LayerGrid rows={rows} locale={locale} hrefFor={hrefFor} />
          </Container>
        </section>
      ) : null}

      {world.process.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="built-steps"
          className="measured-grid bg-surface py-section text-ink"
        >
          <Container className="grid gap-12 lg:grid-cols-12 lg:gap-x-fit-lg-12">
            <div className="flex flex-col gap-6 lg:col-span-3">
              <AsideIndex index="03" name={t.steps.name} />
              <Heading level={2} size="heading-1" id="built-steps">
                {t.steps.heading}
              </Heading>
            </div>
            <div className="lg:col-span-9 lg:pt-2">
              <BuiltSteps steps={world.process} rtl={locale === "ar"} />
            </div>
          </Container>
        </section>
      ) : null}

      {world.work.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="built-work"
          className="border-t border-line-subtle bg-surface py-section text-ink"
        >
          <Container className="flex flex-col gap-12">
            <div className="flex flex-wrap items-end justify-between gap-6">
              <div className="flex flex-col gap-4">
                <AsideIndex index="04" name={t.work.name} />
                <Heading level={2} size="heading-1" id="built-work">
                  {t.work.heading}
                </Heading>
              </div>
              <Link
                href={editionPath(edition, "/work")}
                className="min-h-11 content-center font-semibold text-ink underline decoration-1 underline-offset-[0.2em] hover:decoration-2"
              >
                {ui.worlds.allWork}
              </Link>
            </div>
            <ul className="grid gap-12 md:grid-cols-2">
              {world.work.map((work) => (
                <li key={work.slug}>
                  <Link
                    href={editionPath(edition, `/work/${work.slug}`)}
                    className="group flex flex-col gap-5 outline-offset-8"
                  >
                    {work.coverImage ? (
                      <CropPlate ratio="4/3">
                        <SanityImage
                          image={work.coverImage}
                          ratio="4/3"
                          sizes="(min-width: 88rem) 40rem, (min-width: 48rem) 45vw, 100vw"
                          alt=""
                        />
                      </CropPlate>
                    ) : null}
                    <h3 className="text-heading-3 font-semibold text-ink group-hover:underline">
                      {work.title}
                    </h3>
                    <p className="label-mono text-caption text-(--drawing-label)">
                      {workCaption(work)}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </Container>
        </section>
      ) : null}

      <WorldClosing
        side="built"
        id="built-closing"
        heading={t.closing.heading}
        text={t.closing.text}
        quote={t.quote}
        quoteHref={quoteHref}
        whatsapp={contact.whatsapp}
        whatsappLabel={ui.shell.contact.whatsapp}
        whatsappMessage={ui.overview.quoteMessage.built}
        className="border-t border-line-subtle"
        after={
          <TitleBlock
            label={t.titleBlock.label}
            rows={[
              { term: t.titleBlock.drawing, value: door },
              { term: t.titleBlock.sheet, value: t.titleBlock.sheetValue },
              { term: t.titleBlock.studio, value: brandShort },
              {
                term: t.titleBlock.basedIn,
                value: city ? `${city}, ${ui.shell.country.ye}` : null,
              },
              { term: t.titleBlock.scale, value: "1 : 1" },
            ]}
          />
        }
      />
    </>
  );
}
