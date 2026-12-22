import { readFileSync } from "node:fs";
import { join } from "node:path";

import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { VHero } from "@/components/hero/v-hero";
import { Magnetic } from "@/components/motion/magnetic";
import { MediaCursor } from "@/components/motion/media-cursor";
import { MotionLevelReadout } from "@/components/motion/motion-level-readout";
import { MotionSwitch } from "@/components/motion/motion-switch";
import { motionSwitchText } from "@/components/motion/motion-switch-text";
import { PinSection } from "@/components/motion/pin-section";
import { Reveal } from "@/components/motion/reveal";
import { SplitHeadline } from "@/components/motion/split-headline";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CheckboxField } from "@/components/ui/checkbox-field";
import { Container } from "@/components/ui/container";
import { Dialog } from "@/components/ui/dialog";
import { Disclosure, DisclosureGroup } from "@/components/ui/disclosure";
import { FacetDivider } from "@/components/ui/facet-divider";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Glyph } from "@/components/brand/glyph";
import { glyphNames } from "@/components/brand/marks/shapes";
import { markShapes } from "@/components/brand/marks/shapes";
import { ProcessStrip } from "@/components/brand/diagrams/process-strip";
import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { SectorFrame } from "@/components/brand/frames/sector-frame";
import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { CountryMap } from "@/components/maps/country-map";
import { Stat } from "@/components/ui/stat";
import { scenes } from "@/components/brand/art/registry";
import { MediaFrame } from "@/components/ui/media-frame";
import { Menu } from "@/components/ui/menu";
import { contrastRatio, resolveTokens } from "@/components/ui/resolve-tokens";
import { Section } from "@/components/ui/section";
import { SelectField } from "@/components/ui/select-field";
import { StatRow } from "@/components/ui/stat-row";
import { Tag } from "@/components/ui/tag";
import { Text } from "@/components/ui/text";
import { TextField } from "@/components/ui/text-field";
import { TextLink } from "@/components/ui/text-link";
import { contrastPairs } from "@/components/ui/tokens.contrast";
import { TriggerButton } from "@/components/ui/trigger-button";
import { colorTokens, typeLevels, type TypeLevel } from "@/lib/cn";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { formatNumber } from "@/lib/i18n/format";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { countryMaps } from "@/lib/maps";

import { previewCopy, type PreviewCopy } from "./fixtures";
import { MediaPreview } from "./media-preview";

// The design system preview (spec 0004, AC-13): local dev and Vercel
// Preview only. Prerendered, so VERCEL_ENV is read at build time and a
// Production build has no page here. Never in the sitemap or llms.txt.

export async function generateMetadata(): Promise<Metadata> {
  const { locale } = await getEdition();
  return {
    title: previewCopy[locale].title,
    robots: { index: false, follow: false },
  };
}

// globals.css is the one source of the token values; the same resolver
// runs in the contrast test.
function readGlobalsCss(): string {
  return readFileSync(
    join(process.cwd(), "src", "app", "(site)", "globals.css"),
    "utf8",
  );
}

const ratioText = (locale: Locale, ratio: number) =>
  `${formatNumber(locale, Math.round(ratio * 100) / 100)}:1`;

function Block({
  id,
  title,
  tone,
  door,
  children,
}: {
  id: string;
  title: string;
  tone?: "light";
  door?: "built" | "seen";
  children: ReactNode;
}) {
  return (
    <Section
      id={id}
      tone={tone}
      door={door}
      aria-labelledby={`${id}-title`}
      className="border-t border-line-subtle"
    >
      <Container className="flex flex-col gap-12">
        <Heading level={2} size="heading-1" id={`${id}-title`}>
          {title}
        </Heading>
        {children}
      </Container>
    </Section>
  );
}

/** A wide table in its own labeled, focusable scroll region (AC-12). */
function ScrollRegion({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  return (
    <div
      role="region"
      aria-label={label}
      tabIndex={0}
      className="overflow-x-auto border border-line-subtle"
    >
      {children}
    </div>
  );
}

const cellClass = "border-b border-line-subtle px-4 py-3 text-start";

function Swatch({ hex }: { hex: string }) {
  return (
    <span className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="size-6 shrink-0 border border-line"
        style={{ backgroundColor: hex }}
      />
      <bdi dir="ltr" className="text-small">
        {hex}
      </bdi>
    </span>
  );
}

function ColorTable({ css, copy }: { css: string; copy: PreviewCopy }) {
  const dark = resolveTokens(css, "dark");
  const light = resolveTokens(css, "light");
  return (
    <ScrollRegion label={`${copy.sections.colors} · ${copy.tableLabels.table}`}>
      <table className="w-full min-w-xl border-collapse text-small">
        <thead className="text-ink-muted">
          <tr>
            <th scope="col" className={cellClass}>
              {copy.tableLabels.token}
            </th>
            <th scope="col" className={cellClass}>
              {copy.tableLabels.dark}
            </th>
            <th scope="col" className={cellClass}>
              {copy.tableLabels.light}
            </th>
          </tr>
        </thead>
        <tbody>
          {colorTokens.map((token) => (
            <tr key={token}>
              <th scope="row" className={cellClass}>
                <bdi dir="ltr">{token}</bdi>
              </th>
              <td className={cellClass}>
                <Swatch hex={dark[token]} />
              </td>
              <td className={cellClass}>
                <Swatch hex={light[token]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}

function ContrastTable({
  css,
  copy,
  locale,
}: {
  css: string;
  copy: PreviewCopy;
  locale: Locale;
}) {
  const rows = contrastPairs.map((pair) => {
    const tokens = resolveTokens(css, pair.block);
    return { ...pair, ratio: contrastRatio(tokens[pair.fg], tokens[pair.bg]) };
  });

  return (
    <ScrollRegion
      label={`${copy.sections.contrast} · ${copy.tableLabels.table}`}
    >
      <table className="w-full min-w-2xl border-collapse text-small">
        <thead className="text-ink-muted">
          <tr>
            {[
              copy.tableLabels.block,
              copy.tableLabels.token,
              copy.tableLabels.background,
              copy.tableLabels.ratio,
              copy.tableLabels.pass,
            ].map((label) => (
              <th key={label} scope="col" className={cellClass}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.block}-${row.fg}-${row.bg}-${row.name}`}>
              <td className={cellClass}>
                <bdi dir="ltr">{row.block}</bdi>
              </td>
              <th scope="row" className={cellClass}>
                <bdi dir="ltr">{row.fg}</bdi>
              </th>
              <td className={cellClass}>
                <bdi dir="ltr">{row.bg}</bdi>
              </td>
              <td className={cellClass}>
                <bdi dir="ltr">{ratioText(locale, row.ratio)}</bdi>
              </td>
              <td className={cellClass}>
                {row.ratio >= row.min ? (
                  <bdi dir="ltr">≥ {formatNumber(locale, row.min)}</bdi>
                ) : (
                  <span className="text-danger">{copy.sections.fail}</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </ScrollRegion>
  );
}

// Full class names, so Tailwind finds them.
const typeClass: Record<TypeLevel, string> = {
  "display-1": "font-display text-display-1",
  "display-2": "font-display text-display-2",
  "heading-1": "font-display text-heading-1",
  "heading-2": "font-display text-heading-2",
  "heading-3": "font-sans text-heading-3",
  "heading-4": "font-sans text-heading-4",
  "body-lg": "font-sans text-body-lg",
  body: "font-sans text-body",
  small: "font-sans text-small",
  caption: "font-sans text-caption",
};

function TypeScale({ locale }: { locale: Locale }) {
  const scripts: Locale[] = locale === "ar" ? ["ar", "en"] : ["en", "ar"];
  return (
    <div className="flex flex-col">
      {typeLevels.map((level) => (
        <div
          key={level}
          className="grid gap-4 border-b border-line-subtle py-8 md:grid-cols-[10rem_1fr]"
        >
          <bdi dir="ltr" className="text-small text-ink-muted">
            {level}
          </bdi>
          <div className="flex min-w-0 flex-col gap-4">
            {scripts.map((script) => (
              <p
                key={script}
                lang={script}
                dir={script === "ar" ? "rtl" : "ltr"}
                className={`wrap-break-word ${typeClass[level]}`}
              >
                {level.startsWith("body") || level === "small"
                  ? previewCopy[script].sampleParagraph
                  : previewCopy[script].sampleHeadline}
              </p>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Every brand glyph at the three sizes, in both directions (spec 0019.2, AC-G6). */
function GlyphSet() {
  return (
    <div className="flex flex-col gap-8">
      {(["ltr", "rtl"] as const).map((dir) => (
        <ul
          key={dir}
          dir={dir}
          className="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-px bg-line-subtle"
        >
          {glyphNames.map((name) => (
            <li
              key={name}
              className="flex flex-col items-center gap-3 bg-surface p-4 text-ink"
            >
              <span className="flex items-end gap-3">
                <Glyph name={name} size="sm" />
                <Glyph name={name} size="md" />
                <Glyph name={name} size="lg" />
              </span>
              <bdi dir="ltr" className="text-small text-ink-muted">
                {name}
                {dir === "rtl" ? " · rtl" : ""}
              </bdi>
            </li>
          ))}
        </ul>
      ))}
    </div>
  );
}

/**
 * Every registered country (spec 0020.3, AC-M8), in both directions: the
 * layout turns, the geography does not.
 */
function CountryMaps({ locale }: { locale: Locale }) {
  return (
    <div className="flex flex-col gap-24">
      {(["ltr", "rtl"] as const).map((dir) => (
        <div key={dir} dir={dir} className="flex flex-col gap-24">
          {Object.values(countryMaps).map((country) => (
            <div key={country.code} data-map-preview={country.code}>
              <CountryMap
                country={country}
                locale={locale}
                heading={
                  <Heading level={3} size="heading-2">
                    {country.name[locale]}
                  </Heading>
                }
              />
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}

/**
 * The art system (spec 0020, AC-9): every registered scene in full and as
 * its card crop, and every mark, in both directions. The motion switch in
 * the motion block below changes the level for all of it.
 */
function ArtSystem({ copy, locale }: { copy: PreviewCopy; locale: Locale }) {
  const { art } = dictionaryFor(locale);
  const marks = Object.keys(markShapes) as (keyof typeof markShapes)[];
  return (
    <div className="flex flex-col gap-12">
      {(["ltr", "rtl"] as const).map((dir) => (
        <div key={dir} dir={dir} className="flex flex-col gap-8">
          {scenes.map((piece) => (
            <figure
              key={piece.name}
              data-art-preview={piece.name}
              className="flex flex-wrap items-end gap-6"
            >
              <ArtTrigger className="w-full max-w-[46rem]">
                {piece.render(art)}
              </ArtTrigger>
              <ArtTrigger className="w-full max-w-80">
                {piece.render(art, { crop: true })}
              </ArtTrigger>
              <figcaption className="w-full text-small text-ink-muted">
                <bdi dir="ltr">{piece.name}</bdi>
                {` · ${copy.sections.artScenes} · ${copy.sections.artCrop} · ${dir}`}
              </figcaption>
            </figure>
          ))}
          <ul
            aria-label={copy.sections.artMarks}
            className="flex flex-wrap gap-6 text-ink"
          >
            {marks.map((name) => (
              <li key={name} className="flex items-end gap-3">
                <Glyph name={name} />
                <bdi dir="ltr" className="text-small text-ink-muted">
                  {name}
                </bdi>
              </li>
            ))}
          </ul>
          <ArtTrigger>
            <ProcessStrip
              titles={Object.values(art.emblem.facets)}
              rtl={dir === "rtl"}
            />
          </ArtTrigger>
        </div>
      ))}
      <figure className="flex flex-col gap-6">
        <div className="grid gap-6 sm:grid-cols-3">
          <SectorFrame image={null} />
          <SectorFrame image={null} rendering="lit" />
          <div className="relative">
            <div className="aspect-[4/3] bg-surface-raised" />
            <CornerFacets sides={["built", "seen"]} />
          </div>
        </div>
        <dl className="grid gap-6 sm:grid-cols-3">
          <Stat
            value={12}
            label={copy.sections.artFrames}
            locale={locale}
            plus
          />
        </dl>
        <figcaption className="text-small text-ink-muted">
          {copy.sections.artFrames}
        </figcaption>
      </figure>
      <figure className="flex flex-col gap-4">
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="art-pattern art-pattern-trim h-40 border border-line-subtle" />
          <div className="art-pattern art-pattern-glass h-40 border border-line-subtle" />
        </div>
        <figcaption className="text-small text-ink-muted">
          {copy.sections.artTiles}
        </figcaption>
      </figure>
    </div>
  );
}

function ButtonSet({ copy, home }: { copy: PreviewCopy; home: string }) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center gap-4">
        <Button href={home} iconPosition="end">
          {copy.buttonLabels.primary}
        </Button>
        <Button variant="secondary">{copy.buttonLabels.secondary}</Button>
        <Button variant="ghost">{copy.buttonLabels.ghost}</Button>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Button size="sm">{copy.buttonLabels.primary}</Button>
        <Button size="lg">{copy.buttonLabels.primary}</Button>
        <Button variant="secondary" icon={<Glyph name="email" size="sm" />}>
          {copy.buttonLabels.secondary}
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Text as="span" size="small" tone="muted">
          {copy.sections.disabled}
        </Text>
        <Button disabled>{copy.buttonLabels.primary}</Button>
        <Button variant="secondary" disabled>
          {copy.buttonLabels.secondary}
        </Button>
        <Button variant="ghost" disabled>
          {copy.buttonLabels.ghost}
        </Button>
        <Text as="span" size="small" tone="muted">
          {copy.sections.focused}
        </Text>
        <Button
          variant="secondary"
          className="outline-2 outline-offset-2 outline-focus outline-solid"
        >
          {copy.buttonLabels.secondary}
        </Button>
      </div>
    </div>
  );
}

function AccentPanel({ copy }: { copy: PreviewCopy }) {
  const name = copy.accent.name;
  return (
    <div className="grid min-w-0 lg:grid-cols-2">
      {(["dark", "light"] as const).map((tone) => (
        <Section
          key={tone}
          tone={tone}
          door="seen"
          spacing="none"
          className="flex min-w-0 flex-col gap-6 border border-line-subtle p-6 md:p-10"
        >
          <Eyebrow>
            {name} ·{" "}
            {tone === "dark" ? copy.sections.onDark : copy.sections.onLight}
          </Eyebrow>
          <Heading level={3} size="heading-2">
            {copy.card.title}
          </Heading>
          <div className="flex flex-wrap items-center gap-4">
            <Button iconPosition="end">{copy.buttonLabels.primary}</Button>
            <Tag tone="seen">{copy.sections.seen}</Tag>
            <span className="font-display text-heading-2 text-highlight">
              <bdi dir="ltr">+40%</bdi>
            </span>
          </div>
        </Section>
      ))}
    </div>
  );
}

function ContentBlocks({
  copy,
  locale,
  edition,
}: {
  copy: PreviewCopy;
  locale: Locale;
  edition: Edition;
}) {
  const media = (
    <div
      aria-hidden="true"
      className="bg-linear-to-br from-surface-raised via-line-subtle to-surface"
    />
  );
  return (
    <div className="flex flex-col gap-16">
      <div className="grid gap-12 md:grid-cols-3">
        <Card
          href={editionPath(edition)}
          eyebrow={copy.card.eyebrow}
          title={copy.card.title}
          media={
            <MediaFrame ratio="4/3" facet>
              {media}
            </MediaFrame>
          }
        >
          {copy.card.body}
        </Card>
        <Card
          eyebrow={copy.card.eyebrow}
          title={copy.card.title}
          media={
            <MediaFrame ratio="16/9" facet>
              {media}
            </MediaFrame>
          }
        >
          {copy.card.body}
        </Card>
        <Card title={copy.card.title}>{copy.card.body}</Card>
      </div>
      <div className="flex flex-wrap gap-3">
        <Tag>{copy.serviceOptions[0]?.label}</Tag>
        <Tag tone="built">{copy.sections.built}</Tag>
        <Tag tone="seen">{copy.sections.seen}</Tag>
      </div>
      <div className="flex flex-col gap-4">
        <Text size="small" tone="muted">
          {copy.sections.demoNumbers}
        </Text>
        <StatRow
          locale={locale}
          stats={{
            projects: copy.stats.projects,
            years: copy.stats.years,
            clients: copy.stats.clients,
          }}
        />
      </div>
    </div>
  );
}

function FormFields({ copy, prefix }: { copy: PreviewCopy; prefix: string }) {
  const { field } = copy;
  return (
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      <TextField label={field.name} name={`${prefix}-name`} isRequired />
      <TextField
        label={field.email}
        name={`${prefix}-email`}
        type="email"
        isRequired
        description={field.description}
        defaultValue="name@"
        errorMessage={field.errorEmail}
      />
      <SelectField
        label={field.service}
        name={`${prefix}-service`}
        items={copy.serviceOptions}
        isRequired
      />
      <SelectField
        label={field.service}
        items={copy.serviceOptions}
        errorMessage={field.errorRequired}
      />
      <TextField
        label={field.message}
        name={`${prefix}-message`}
        multiline
        className="md:col-span-2"
      />
      <div className="flex min-w-0 flex-col gap-2">
        <CheckboxField isRequired>{field.consent}</CheckboxField>
        <CheckboxField defaultSelected>{field.consent}</CheckboxField>
        <CheckboxField errorMessage={field.errorRequired} isRequired>
          {field.consent}
        </CheckboxField>
      </div>
      <div className="flex min-w-0 flex-col gap-6">
        <Text size="small" tone="muted">
          {copy.sections.disabled}
        </Text>
        <TextField label={field.name} isDisabled defaultValue={field.name} />
        <SelectField
          label={field.service}
          items={copy.serviceOptions}
          isDisabled
        />
        <CheckboxField isDisabled>{field.consent}</CheckboxField>
      </div>
    </div>
  );
}

function Overlays({ copy, home }: { copy: PreviewCopy; home: string }) {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Dialog
        title={copy.dialog.title}
        trigger={<TriggerButton>{copy.dialog.trigger}</TriggerButton>}
      >
        <p>{copy.dialog.body}</p>
      </Dialog>
      <Dialog
        variant="sheet"
        title={copy.dialog.title}
        trigger={<TriggerButton>{copy.sheetTrigger}</TriggerButton>}
      >
        <p>{copy.dialog.body}</p>
      </Dialog>
      <Menu
        label={copy.menu.trigger}
        trigger={
          <TriggerButton variant="ghost">{copy.menu.trigger}</TriggerButton>
        }
        items={copy.menu.items.map((label, index) => ({
          id: `item-${index}`,
          label,
          href: home,
        }))}
      />
    </div>
  );
}

/** Every motion piece, the switch and the level now (spec 0005, AC-13). */
function MotionPieces({
  copy,
  locale,
  home,
}: {
  copy: PreviewCopy;
  locale: Locale;
  home: string;
}) {
  const { motion } = dictionaryFor(locale).ui;
  return (
    <div className="flex flex-col gap-16">
      <div className="flex flex-col gap-6">
        <Text tone="muted" className="max-w-(--container-prose)">
          {copy.motion.intro}
        </Text>
        <MotionSwitch text={motionSwitchText(motion)} />
        <MotionLevelReadout
          label={copy.motion.currentLevel}
          names={{
            full: motion.levelFull,
            light: motion.levelLight,
            still: motion.levelStill,
          }}
        />
      </div>
      <Reveal as="ul" stagger className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {copy.motion.revealItems.map((item) => (
          <li
            key={item}
            className="min-w-0 border border-line-subtle p-6 text-body-lg wrap-break-word"
          >
            {item}
          </li>
        ))}
      </Reveal>
      <Reveal axis="inline">
        <Text size="body-lg" className="max-w-(--container-prose)">
          {copy.motion.inlineReveal}
        </Text>
      </Reveal>
      <SplitHeadline>
        <Heading level={3} size="display-2">
          {copy.motion.splitHeading}
        </Heading>
      </SplitHeadline>
      <SplitHeadline>
        <Heading level={3} size="heading-2">
          {copy.motion.linkedHeading.before}
          <TextLink href={home}>{copy.motion.linkedHeading.link}</TextLink>
        </Heading>
      </SplitHeadline>
      <div className="flex flex-col gap-6">
        <Heading level={3} size="heading-2">
          {copy.motion.pinHeading}
        </Heading>
        <PinSection>
          {copy.motion.pinCards.map((card) => (
            <Card
              key={card.title}
              title={card.title}
              headingLevel={4}
              className="border border-line-subtle p-6"
            >
              {card.body}
            </Card>
          ))}
        </PinSection>
      </div>
      <div className="flex flex-wrap items-start gap-12">
        <Magnetic>
          <Button href={home}>{copy.buttonLabels.primary}</Button>
        </Magnetic>
        <div className="w-full max-w-md">
          <MediaCursor label={motion.cursorView}>
            <MediaFrame ratio="16/9" facet>
              <div
                aria-hidden="true"
                className="size-full bg-linear-to-br from-surface-raised via-line-subtle to-surface"
              />
            </MediaFrame>
          </MediaCursor>
        </div>
      </div>
    </div>
  );
}

/** The V hero over a plain decorative poster (spec 0012). */
function HeroPreview({ copy, home }: { copy: PreviewCopy; home: string }) {
  return (
    <div className="flex flex-col gap-8">
      <Text tone="muted" className="max-w-(--container-prose)">
        {copy.hero.intro}
      </Text>
      <VHero
        className="flex min-h-[34rem] flex-col justify-end border border-line-subtle md:min-h-[40rem]"
        poster={
          <div
            aria-hidden="true"
            className="bg-linear-to-br from-surface-raised via-surface to-line-subtle"
          />
        }
      >
        <div className="flex flex-col items-start gap-6 bg-linear-to-t from-surface via-surface/85 to-transparent p-6 pt-24 md:p-12 md:pt-32">
          <Heading level={3} size="display-2" eyebrow={copy.hero.eyebrow}>
            {copy.hero.title}
          </Heading>
          <Text size="body-lg" className="max-w-(--container-prose)">
            {copy.hero.body}
          </Text>
          <Button href={home} iconPosition="end">
            {copy.buttonLabels.primary}
          </Button>
        </div>
      </VHero>
    </div>
  );
}

export default async function DesignPreviewPage() {
  // Outside any Suspense, so a Production build answers a real 404.
  if (process.env.VERCEL_ENV === "production") notFound();

  const { edition, locale } = await getEdition();
  const copy = previewCopy[locale];
  const css = readGlobalsCss();

  return (
    <>
      <main id="main" tabIndex={-1} className="focus:outline-none">
        <Section door="built">
          <Container className="flex flex-col gap-8">
            <Heading level={1} size="display-1" eyebrow="Future Vision">
              {copy.title}
            </Heading>
            <Text
              size="body-lg"
              tone="muted"
              className="max-w-(--container-prose)"
            >
              {copy.intro}
            </Text>
            <FacetDivider className="mt-8" />
          </Container>
        </Section>

        <Block id="colors" title={copy.sections.colors}>
          <ColorTable css={css} copy={copy} />
        </Block>

        <Block id="contrast" title={copy.sections.contrast}>
          <ContrastTable css={css} copy={copy} locale={locale} />
        </Block>

        <Block id="accent" title={copy.accent.heading}>
          <AccentPanel copy={copy} />
        </Block>

        <Block id="type" title={copy.sections.type}>
          <TypeScale locale={locale} />
        </Block>

        <Block id="spacing" title={copy.sections.spacing}>
          <div className="flex flex-col gap-6">
            {[
              ["--spacing-gutter", "w-gutter"],
              ["--spacing-section", "w-section"],
            ].map(([name, width]) => (
              <div
                key={name}
                className="flex flex-wrap items-center gap-x-6 gap-y-2"
              >
                <bdi
                  dir="ltr"
                  className="text-small text-ink-muted sm:w-40 sm:shrink-0"
                >
                  {name}
                </bdi>
                <span
                  aria-hidden="true"
                  className={`h-4 max-w-full bg-highlight ${width}`}
                />
              </div>
            ))}
            <Text size="small" tone="muted">
              <bdi dir="ltr">
                --container-site: 88rem · --container-prose: 42rem
              </bdi>
            </Text>
          </div>
        </Block>

        <Block id="facets" title={copy.sections.facets}>
          <div className="flex flex-wrap items-end gap-8">
            <span className="facet facet-sm block size-20 [--facet-border:var(--line)]">
              <FacetLayer />
            </span>
            <span className="facet facet-lg block size-40 [--facet-border:var(--line)] [--facet-fill:var(--surface-raised)]">
              <FacetLayer />
            </span>
            <Eyebrow>{copy.card.eyebrow}</Eyebrow>
          </div>
          <FacetDivider />
        </Block>

        {(["dark", "light"] as const).map((tone) =>
          (["built", "seen"] as const).map((door) => (
            <Block
              key={`${tone}-${door}`}
              id={`buttons-${tone}-${door}`}
              title={`${copy.sections.buttons} · ${tone === "dark" ? copy.sections.onDark : copy.sections.onLight} · ${copy.sections[door]}`}
              tone={tone === "light" ? "light" : undefined}
              door={door}
            >
              <Heading level={3} eyebrow={copy.sections[door]}>
                {copy.sampleHeadline}
              </Heading>
              <ButtonSet copy={copy} home={editionPath(edition)} />
            </Block>
          )),
        )}

        <Block id="links" title={copy.sections.links}>
          <Text size="body-lg" className="max-w-(--container-prose)">
            {copy.sampleParagraph}{" "}
            <TextLink href={editionPath(edition)}>
              {copy.buttonLabels.ghost}
            </TextLink>
          </Text>
          <div className="flex flex-wrap gap-8">
            <TextLink href="https://example.com" external>
              example.com
            </TextLink>
            <TextLink
              href="mailto:hello@example.com"
              tone="ink"
              className="wrap-anywhere"
            >
              hello@example.com
            </TextLink>
          </div>
        </Block>

        <Block id="glyphs" title={copy.sections.glyphs}>
          <GlyphSet />
        </Block>

        <Block
          id="glyphs-light"
          title={`${copy.sections.glyphs} · ${copy.sections.onLight}`}
          tone="light"
        >
          <GlyphSet />
        </Block>

        <Block id="art" title={copy.sections.art}>
          <ArtSystem copy={copy} locale={locale} />
        </Block>

        <Block
          id="art-light"
          title={`${copy.sections.art} · ${copy.sections.onLight}`}
          tone="light"
        >
          <ArtSystem copy={copy} locale={locale} />
        </Block>

        <Block id="maps" title={copy.sections.maps}>
          <CountryMaps locale={locale} />
        </Block>

        <Block
          id="maps-light"
          title={`${copy.sections.maps} · ${copy.sections.onLight}`}
          tone="light"
        >
          <CountryMaps locale={locale} />
        </Block>

        <Block id="content" title={copy.sections.content}>
          <ContentBlocks copy={copy} locale={locale} edition={edition} />
        </Block>

        <Block
          id="content-light"
          title={`${copy.sections.content} · ${copy.sections.onLight}`}
          tone="light"
        >
          <ContentBlocks copy={copy} locale={locale} edition={edition} />
        </Block>

        <Block id="forms" title={copy.sections.forms}>
          <FormFields copy={copy} prefix="dark" />
        </Block>

        <Block
          id="forms-light"
          title={`${copy.sections.forms} · ${copy.sections.onLight}`}
          tone="light"
        >
          <FormFields copy={copy} prefix="light" />
        </Block>

        <Block id="overlays" title={copy.sections.overlays}>
          <Overlays copy={copy} home={editionPath(edition)} />
        </Block>

        <Block
          id="overlays-light"
          title={`${copy.sections.overlays} · ${copy.sections.onLight}`}
          tone="light"
        >
          <Overlays copy={copy} home={editionPath(edition)} />
        </Block>

        <Block id="disclosure" title={copy.sections.disclosure}>
          <DisclosureGroup id="faq" exclusive>
            {copy.faq.map((item, index) => (
              <Disclosure
                key={item.question}
                title={item.question}
                defaultOpen={index === 0}
              >
                {item.answer}
              </Disclosure>
            ))}
          </DisclosureGroup>
        </Block>

        <Block id="media" title={copy.media.heading}>
          <MediaPreview edition={edition} copy={copy} />
        </Block>

        <Block id="hero" title={copy.hero.heading}>
          <HeroPreview copy={copy} home={editionPath(edition)} />
        </Block>

        <Block id="motion" title={copy.motion.heading}>
          <MotionPieces
            copy={copy}
            locale={locale}
            home={editionPath(edition)}
          />
        </Block>
      </main>
    </>
  );
}
