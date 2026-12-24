import Link from "next/link";

import { RichText } from "@/components/content/rich-text";
import { SanityImage } from "@/components/media/sanity-image";
import { QuoteBlock } from "@/components/service/quote-block";
import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

import { ServiceGlyph } from "@/components/brand/icons/brand-icon";
import { ServiceScene } from "@/components/brand/scenes/service-scene";
import {
  builtIndexOf,
  builtSystem,
  isBuiltLayer,
  otherServices,
  twoDigits,
} from "../indexes";
import { ServiceFaq, type WorldServicePage } from "../service-parts";
import type { WorldContact } from "../types";
import { workCaption } from "../types";
import { BuiltSteps } from "./built-steps";
import { CropPlate } from "./crop-plate";
import { MeasuredRule } from "./measured-rule";
import { Ruler } from "./ruler";

const sectionClass = "bg-surface py-section text-ink";

/** A section heading in the Built voice: a mono index above an h2. */
function SectionHead({
  id,
  index,
  title,
}: {
  id: string;
  index: string;
  title: string;
}) {
  return (
    <div className="flex flex-col gap-3">
      <span className="label-mono text-caption text-(--drawing-label)">
        {index}
      </span>
      <Heading level={2} size="heading-1" id={id}>
        {title}
      </Heading>
    </div>
  );
}

/**
 * The Built service template (spec 0019.1, AC-D11 to AC-D13): a sheet of
 * the live schematic. Sections in a fixed order, each left out when empty,
 * alternating shapes. Never shows the Seen only fields.
 */
export function BuiltService({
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
  const t = ui.worlds.built;
  const index = builtIndexOf(service.doorServices, service.slug);
  const layerName = isBuiltLayer(service.layer)
    ? ui.worlds.layers[service.layer].name
    : null;
  const indexes = new Map(
    builtSystem(service.doorServices).flatMap((row) =>
      row.services.map((entry) => [entry.item.slug, entry.index] as const),
    ),
  );
  const others = otherServices(
    service.doorServices,
    service.slug,
    service.layer,
  );
  const hrefFor = (slug: string) => editionPath(edition, `/services/${slug}`);

  return (
    <>
      <section
        data-door="built"
        aria-labelledby="service-title"
        className="measured-grid @container/split relative bg-surface text-ink"
      >
        <Ruler />
        <Container className="grid items-center gap-12 pt-6 pb-section split:grid-cols-12">
          <div className="flex flex-col gap-6 split:col-span-6">
            <p className="flex items-center gap-3 text-caption text-(--drawing-label)">
              <ServiceGlyph glyph={service.glyph} side="built" />
              <span className="label-mono">
                {index && layerName
                  ? t.serviceSheet(index, layerName)
                  : ui.shell.door.built.name}
              </span>
            </p>
            <Heading level={1} size="display-2" id="service-title">
              {service.title}
            </Heading>
            <MeasuredRule className="max-w-md" />
            {service.summary ? (
              <Text size="body-lg" tone="muted">
                {service.summary}
              </Text>
            ) : null}
            <div>
              <Button href={editionPath(edition, "/contact")} size="lg">
                {t.quote}
              </Button>
            </div>
          </div>
          {service.coverImage ? (
            <CropPlate ratio="4/3" className="split:col-span-6">
              <SanityImage
                image={service.coverImage}
                ratio="4/3"
                sizes="(min-width: 88rem) 40rem, (min-width: 64rem) 45vw, 100vw"
                lcp
              />
            </CropPlate>
          ) : (
            <ServiceScene
              glyph={service.glyph}
              side="built"
              words={art}
              className="split:col-span-6"
            />
          )}
        </Container>
      </section>

      {service.body ? (
        <section
          data-door="built"
          aria-labelledby="service-overview"
          className={sectionClass}
        >
          <Container width="prose" className="flex flex-col gap-8">
            <SectionHead
              id="service-overview"
              index="01"
              title={t.sections.overview}
            />
            <RichText value={service.body} />
          </Container>
        </section>
      ) : null}

      {service.specs.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="service-specs"
          className={`measured-grid @container/split ${sectionClass}`}
        >
          <Container className="grid gap-10 split:grid-cols-12">
            <div className="split:col-span-4">
              <SectionHead
                id="service-specs"
                index="02"
                title={t.sections.specs}
              />
            </div>
            <dl className="border-t border-(--drawing-line) split:col-span-8">
              {service.specs.map((spec) => (
                <div
                  key={spec.key}
                  className="grid gap-1 border-b border-(--drawing-line) py-4 sm:grid-cols-2 sm:gap-8"
                >
                  <dt className="label-mono text-caption text-(--drawing-label) latin:uppercase">
                    {spec.label}
                  </dt>
                  <dd className="label-mono text-small text-ink">
                    {spec.value}
                  </dd>
                </div>
              ))}
            </dl>
          </Container>
        </section>
      ) : null}

      {service.deliverables.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="service-deliverables"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-10">
            <SectionHead
              id="service-deliverables"
              index="03"
              title={t.sections.deliverables}
            />
            {/* The lines belong to the cells, so a row that is not full leaves
                open page beside it, never a filled block. */}
            <ol className="grid gap-px p-px sm:grid-cols-2 lg:grid-cols-4">
              {service.deliverables.map((item, position) => (
                <li
                  key={item.key}
                  className="flex flex-col gap-3 bg-surface p-6 outline outline-line-subtle"
                >
                  <span className="label-mono text-caption text-(--drawing-label)">
                    {`D-${twoDigits(position + 1)}`}
                  </span>
                  <h3 className="text-heading-4 font-semibold">{item.title}</h3>
                  <p className="text-small text-ink-muted">{item.text}</p>
                </li>
              ))}
            </ol>
          </Container>
        </section>
      ) : null}

      {service.process.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="service-steps"
          className={`measured-grid ${sectionClass}`}
        >
          <Container className="flex flex-col gap-10">
            <SectionHead
              id="service-steps"
              index="04"
              title={t.steps.heading}
            />
            <BuiltSteps steps={service.process} rtl={locale === "ar"} />
          </Container>
        </section>
      ) : null}

      {service.relatedWork.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="service-work"
          className={sectionClass}
        >
          <Container className="flex flex-col gap-10">
            <SectionHead
              id="service-work"
              index="05"
              title={t.sections.relatedWork}
            />
            <ul className="grid gap-12 md:grid-cols-3">
              {service.relatedWork.map((work) => (
                <li key={work.slug}>
                  <Link
                    href={editionPath(edition, `/work/${work.slug}`)}
                    className="group flex flex-col gap-4 outline-offset-8"
                  >
                    {work.coverImage ? (
                      <CropPlate ratio="4/3">
                        <SanityImage
                          image={work.coverImage}
                          ratio="4/3"
                          sizes="(min-width: 48rem) 30vw, 100vw"
                          alt=""
                        />
                      </CropPlate>
                    ) : null}
                    <h3 className="text-heading-4 font-semibold group-hover:underline">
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

      <ServiceFaq heading={t.sections.faq} items={service.faq} side="built" />

      <QuoteBlock
        title={service.title}
        side="built"
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={ui.service.cta}
      />

      {others.length > 0 ? (
        <section
          data-door="built"
          aria-labelledby="service-others"
          className={`border-t border-line-subtle ${sectionClass}`}
        >
          <Container className="flex flex-col gap-10">
            <Heading level={2} size="heading-1" id="service-others">
              {t.sections.other}
            </Heading>
            <ul className="grid gap-px p-px sm:grid-cols-2 lg:grid-cols-4">
              {others.map((other) => (
                <li
                  key={other.slug}
                  className="bg-surface outline outline-line-subtle"
                >
                  <Link
                    href={hrefFor(other.slug)}
                    className="group flex h-full min-h-11 flex-col gap-3 p-5 outline-offset-[-2px] hover:bg-surface-raised"
                  >
                    <span className="flex items-center justify-between gap-3 text-(--drawing-label)">
                      <span className="label-mono text-caption" dir="ltr">
                        {indexes.get(other.slug) ?? ""}
                      </span>
                      <ServiceGlyph glyph={other.glyph} side="built" />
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
