import type { ReactNode } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import {
  diagrams,
  emblems,
  scenes,
  states,
  type ArtPiece,
} from "@/components/brand/art/registry";
import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { SectorFrame } from "@/components/brand/frames/sector-frame";
import {
  LogoLockup,
  type LogoLockupVariant,
} from "@/components/brand/logo-lockup";
import { glyphNames } from "@/components/brand/marks/shapes";
import { CountryMap } from "@/components/maps/country-map";
import { Heading } from "@/components/ui/heading";
import { Stat } from "@/components/ui/stat";
import { cn } from "@/lib/cn";
import { locales, type Locale } from "@/lib/i18n/editions";
import { countryMaps } from "@/lib/maps";
import { shareArtPath, shareKinds } from "@/lib/seo/share-art";
import { shareImageSize } from "@/lib/seo/share-image";

import { Block } from "../block";
import { previewCopy, type PreviewCopy } from "../fixtures";
import { ArtLevelSwitch } from "./art-level-switch";
import { IconSheet } from "./icon-sheet";
import { MarkPreview, PiecePreview } from "./piece-preview";

// The whole brand art system on one page (spec 0020, AC-9). Every group is
// read from the lists the site itself uses, never typed again, so a new
// piece shows here by itself; art-showcase.test.ts fails if one is missing.

const directions = ["ltr", "rtl"] as const;
type Direction = (typeof directions)[number];

export const lockupVariants = [
  "horizontal",
  "stacked",
  "mark",
] as const satisfies readonly LogoLockupVariant[];

/** The icon files a browser or a phone asks for, at the size shown here. */
export const appIcons = [
  { name: "tab", src: "/icon.svg", side: 48 },
  { name: "favicon", src: "/favicon.ico", side: 32 },
  { name: "small", src: "/icon/192", side: 96 },
  { name: "large", src: "/icon/512", side: 160 },
  { name: "maskable", src: "/icon/maskable", side: 160 },
  { name: "apple", src: "/apple-icon", side: 96 },
] as const;

/**
 * Skips the style, layout and paint of a drawing until it nears the screen
 * (spec 0020, AC-6). Thousands of shapes sit below the first screen here,
 * and styling them all at once is what kept the page from waking up.
 */
const offScreen =
  "[content-visibility:auto] [contain-intrinsic-block-size:auto_30rem]";

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-8">
      <Heading level={3} size="heading-3">
        {title}
      </Heading>
      {children}
    </div>
  );
}

/** What a piece is, in the page's own direction, whatever box it sits in. */
function Caption({
  copy,
  name,
  children,
}: {
  copy: PreviewCopy;
  /** The piece's name in code. */
  name: string;
  children?: ReactNode;
}) {
  return (
    <figcaption
      dir={copy.art.direction}
      className="flex w-full flex-col text-small text-ink-muted"
    >
      <span className="font-semibold text-ink">
        <bdi dir="ltr">{name}</bdi>
      </span>
      {children}
    </figcaption>
  );
}

/** Runs `render` once per direction, each under its own label. */
function BothWays({
  copy,
  render,
}: {
  copy: PreviewCopy;
  render: (dir: Direction) => ReactNode;
}) {
  return directions.map((dir) => (
    <div key={dir} dir={dir} className="flex min-w-0 flex-col gap-6">
      <p className="text-caption text-ink-muted">{copy.art.directions[dir]}</p>
      {render(dir)}
    </div>
  ));
}

function LevelSwitch({ copy }: { copy: PreviewCopy }) {
  return (
    <ArtLevelSwitch
      label={copy.art.levelLabel}
      note={copy.art.levelNote}
      names={copy.art.levels}
    />
  );
}

/** Every mark at its three sizes. */
function Marks({ copy }: { copy: PreviewCopy }) {
  return (
    <BothWays
      copy={copy}
      render={() => (
        <ul
          className={cn(
            "grid grid-cols-[repeat(auto-fill,minmax(9.5rem,1fr))] gap-px bg-line-subtle",
            offScreen,
          )}
        >
          {glyphNames.map((name) => (
            <li
              key={name}
              data-mark-preview={name}
              className="flex flex-col items-center gap-3 bg-surface p-4 text-ink"
            >
              <span className="flex items-end gap-3">
                <MarkPreview name={name} />
              </span>
              <bdi dir="ltr" className="text-small text-ink-muted">
                {name}
              </bdi>
            </li>
          ))}
        </ul>
      )}
    />
  );
}

function Art({ copy, locale }: { copy: PreviewCopy; locale: Locale }) {
  return (
    <>
      <LevelSwitch copy={copy} />
      <Group title={copy.art.emblems}>
        <BothWays
          copy={copy}
          render={() => (
            <div className="flex flex-wrap items-start gap-10">
              {emblems.map((piece) => (
                <figure
                  key={piece.name}
                  data-art-preview={piece.name}
                  className={cn(
                    "flex w-full max-w-[46rem] flex-col gap-4",
                    offScreen,
                  )}
                >
                  <ArtTrigger>
                    <PiecePreview piece={piece.name} locale={locale} />
                  </ArtTrigger>
                  <Caption copy={copy} name={piece.name} />
                </figure>
              ))}
            </div>
          )}
        />
      </Group>
      <Group title={copy.art.scenes}>
        <BothWays
          copy={copy}
          render={(dir) =>
            scenes.map((piece) => (
              <figure
                key={piece.name}
                data-art-preview={piece.name}
                className={cn("flex flex-wrap items-end gap-6", offScreen)}
              >
                <ArtTrigger className="w-full max-w-[46rem]">
                  <PiecePreview piece={piece.name} locale={locale} />
                </ArtTrigger>
                {/* The crop hides its labels, so it is the same drawing in
                    both directions: once keeps this long page lighter. */}
                {dir === "ltr" ? (
                  <ArtTrigger className="w-full max-w-80">
                    <PiecePreview piece={piece.name} locale={locale} crop />
                  </ArtTrigger>
                ) : null}
                <Caption copy={copy} name={piece.name}>
                  {dir === "ltr" ? copy.art.sceneNote : null}
                </Caption>
              </figure>
            ))
          }
        />
      </Group>
      <Group title={copy.art.strip}>
        {/* The strip counts along the reading direction, so the registry
            holds one drawing per direction. */}
        {diagrams.map((piece, index) => {
          const dir = directions[index % directions.length];
          return (
            <figure
              key={`${piece.name}-${dir}`}
              dir={dir}
              data-art-preview={piece.name}
              className="flex flex-col gap-4"
            >
              <ArtTrigger>
                <PiecePreview piece={piece.name} dir={dir} locale={locale} />
              </ArtTrigger>
              <Caption copy={copy} name={piece.name}>
                {dir ? copy.art.directions[dir] : null}
              </Caption>
            </figure>
          );
        })}
      </Group>
      <Group title={copy.art.frames}>
        <BothWays
          copy={copy}
          render={() => (
            <>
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
                  label={copy.sections.demoNumbers}
                  locale={locale}
                  plus
                />
              </dl>
            </>
          )}
        />
      </Group>
      <Group title={copy.art.tiles}>
        <div className="grid gap-6 sm:grid-cols-2">
          {(["trim", "glass"] as const).map((tile) => (
            <figure key={tile} className="flex flex-col gap-4">
              <div
                className={cn(
                  "h-40 border border-line-subtle",
                  tile === "trim"
                    ? "art-pattern art-pattern-trim"
                    : "art-pattern art-pattern-glass",
                )}
              />
              <Caption copy={copy} name={tile} />
            </figure>
          ))}
        </div>
      </Group>
    </>
  );
}

/** One state, at the size the site shows it, with when a visitor meets it. */
function State({
  piece,
  copy,
  locale,
  className,
}: {
  piece: ArtPiece;
  copy: PreviewCopy;
  locale: Locale;
  className?: string;
}) {
  return (
    <figure
      data-art-preview={piece.name}
      className={cn(
        "flex min-w-0 flex-col justify-between gap-6 bg-surface p-6",
        className,
      )}
    >
      {/* A mark brings its own size; a scene fills the cell. */}
      <ArtTrigger
        className={cn(
          "flex min-h-28 flex-1 items-center justify-center",
          piece.layer !== "mark" && "*:w-full",
        )}
      >
        <PiecePreview piece={piece.name} locale={locale} />
      </ArtTrigger>
      <Caption copy={copy} name={piece.name}>
        {copy.art.stateNotes[piece.name]}
      </Caption>
    </figure>
  );
}

function States({ copy, locale }: { copy: PreviewCopy; locale: Locale }) {
  const isFace = (piece: ArtPiece) => piece.name.startsWith("assistant-");
  const groups = [
    {
      title: copy.art.pageStates,
      pieces: states.filter((piece) => piece.layer !== "mark"),
      columns: "md:grid-cols-3",
    },
    {
      title: copy.art.smallStates,
      pieces: states.filter(
        (piece) => piece.layer === "mark" && !isFace(piece),
      ),
      columns: "sm:grid-cols-2 lg:grid-cols-4",
    },
    {
      title: copy.art.assistant,
      pieces: states.filter(isFace),
      columns: "sm:grid-cols-2 lg:grid-cols-4",
    },
  ];
  return (
    <>
      <LevelSwitch copy={copy} />
      {groups.map(({ title, pieces, columns }) => (
        <Group key={title} title={title}>
          <BothWays
            copy={copy}
            render={() => (
              <div
                className={cn(
                  "grid gap-px border border-line-subtle bg-line-subtle",
                  columns,
                  offScreen,
                )}
              >
                {pieces.map((piece) => (
                  <State
                    key={piece.name}
                    piece={piece}
                    copy={copy}
                    locale={locale}
                  />
                ))}
              </div>
            )}
          />
        </Group>
      ))}
    </>
  );
}

/** A picture file, never through the image loader: what is served is shown. */
function Picture({
  src,
  alt,
  width,
  height,
  className,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the file itself, not CMS media
    <img
      src={src}
      alt={alt}
      width={width}
      height={height}
      loading="lazy"
      decoding="async"
      className={className}
    />
  );
}

/**
 * The logo with its name, the app icons and the share images. Each lockup
 * is set in its own language, so Arabic runs right to left and English left
 * to right on every edition.
 */
function BrandOutputs({
  copy,
  brands,
}: {
  copy: PreviewCopy;
  brands: Record<Locale, string | null>;
}) {
  return (
    <>
      <Group title={copy.art.lockups}>
        <div className="grid gap-px border border-line-subtle bg-line-subtle lg:grid-cols-2">
          {lockupVariants.flatMap((variant) =>
            locales.map((locale) => {
              const brand = brands[locale];
              return brand ? (
                <figure
                  key={`${variant}-${locale}`}
                  data-lockup-preview={`${variant}-${locale}`}
                  className="flex min-w-0 flex-col justify-between gap-8 bg-surface p-6"
                >
                  <div
                    lang={locale}
                    dir={locale === "ar" ? "rtl" : "ltr"}
                    className={cn(
                      "flex flex-1 items-center py-6",
                      variant !== "horizontal" && "justify-center",
                    )}
                  >
                    <LogoLockup brand={brand} variant={variant} />
                  </div>
                  <Caption copy={copy} name={variant}>
                    {`${copy.art.lockupNotes[variant]} · ${copy.art.languages[locale]}`}
                  </Caption>
                </figure>
              ) : null;
            }),
          )}
        </div>
      </Group>
      <Group title={copy.art.icons}>
        <ul className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
          {appIcons.map(({ name, src, side }) => (
            <li key={name} data-icon-preview={name}>
              <figure className="flex flex-col gap-4">
                <div className="flex h-40 items-end">
                  <Picture
                    src={src}
                    alt=""
                    width={side}
                    height={side}
                    // As a launcher that keeps only the safe zone cuts it.
                    className={cn(
                      "h-auto max-w-full",
                      name === "maskable" && "[clip-path:circle(40%)]",
                    )}
                  />
                </div>
                <Caption copy={copy} name={src}>
                  {copy.art.iconNotes[name]}
                </Caption>
              </figure>
            </li>
          ))}
        </ul>
      </Group>
      <Group title={copy.art.share}>
        <div className="grid gap-8 md:grid-cols-2">
          {shareKinds.flatMap((kind) =>
            locales.map((locale) => (
              <figure
                key={`${kind}-${locale}`}
                data-share-preview={`${kind}-${locale}`}
                className="flex flex-col gap-4"
              >
                <Picture
                  src={shareArtPath(kind, locale)}
                  alt=""
                  width={shareImageSize.width}
                  height={shareImageSize.height}
                  className="h-auto w-full border border-line-subtle"
                />
                <Caption copy={copy} name={kind}>
                  {`${copy.art.shareNotes[kind]} · ${copy.art.languages[locale]}`}
                </Caption>
              </figure>
            )),
          )}
        </div>
      </Group>
    </>
  );
}

/** Every registered country: the layout turns, the geography does not. */
function CountryMaps({ copy, locale }: { copy: PreviewCopy; locale: Locale }) {
  return (
    <BothWays
      copy={copy}
      render={() => (
        <div className="flex flex-col gap-24">
          {Object.values(countryMaps).map((country) => (
            <div
              key={country.code}
              data-map-preview={country.code}
              className={offScreen}
            >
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
      )}
    />
  );
}

/** All the art blocks, each on dark and then on light. */
export function ArtShowcase({
  locale,
  brands,
}: {
  locale: Locale;
  /** `brandShort` from site settings in both languages; null: not readable. */
  brands: Record<Locale, string | null>;
}) {
  const copy = previewCopy[locale];
  // Made anew for each tone: one element shown twice would be drawn once and
  // copied, and its copies would share their SVG ids.
  const blocks = [
    {
      id: "icons",
      title: copy.art.iconSheet.heading,
      content: () => <IconSheet locale={locale} />,
    },
    {
      id: "glyphs",
      title: copy.art.marks,
      content: () => <Marks copy={copy} />,
    },
    {
      id: "art",
      title: copy.art.drawings,
      content: () => <Art copy={copy} locale={locale} />,
    },
    {
      id: "states",
      title: copy.art.statesHeading,
      content: () => <States copy={copy} locale={locale} />,
    },
    {
      id: "brand",
      title: copy.art.brandHeading,
      content: () => <BrandOutputs copy={copy} brands={brands} />,
    },
    {
      id: "maps",
      title: copy.art.maps,
      content: () => <CountryMaps copy={copy} locale={locale} />,
    },
  ];
  return blocks.flatMap(({ id, title, content }) => [
    <Block key={id} id={id} title={title}>
      {content()}
    </Block>,
    <Block
      key={`${id}-light`}
      id={`${id}-light`}
      title={`${title} · ${copy.sections.onLight}`}
      tone="light"
    >
      {content()}
    </Block>,
  ]);
}
