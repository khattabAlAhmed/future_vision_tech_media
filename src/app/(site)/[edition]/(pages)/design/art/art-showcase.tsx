import type { ReactNode } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { RenderedArt } from "@/components/brand/art/rendered-art";
import { ProcessArt } from "@/components/brand/diagrams/process-art";
import { DoorEmblem } from "@/components/brand/emblems/door-emblem";
import { CornerFacets } from "@/components/brand/frames/corner-facet";
import { SectorFrame } from "@/components/brand/frames/sector-frame";
import { BrandIcon } from "@/components/brand/icons/brand-icon";
import {
  LogoLockup,
  type LogoLockupVariant,
} from "@/components/brand/logo-lockup";
import { CountryMap } from "@/components/maps/country-map";
import { FacetDivider } from "@/components/ui/facet-divider";
import { Heading } from "@/components/ui/heading";
import { StatRow } from "@/components/ui/stat-row";
import type { RenderedName } from "@/lib/brand/rendered-art";
import { cn } from "@/lib/cn";
import { locales, type Locale } from "@/lib/i18n/editions";
import { countryMaps } from "@/lib/maps";
import { shareArtPath, shareKinds } from "@/lib/seo/share-art";
import { shareImageSize } from "@/lib/seo/share-image";

import { Block } from "../block";
import { previewCopy } from "../fixtures";
import { artCopy, type ArtCopy, type PieceNote } from "./art-copy";
import { ArtLevelSwitch } from "./art-level-switch";
import {
  doors,
  emblems,
  numbers,
  processSteps,
  scenes,
  states,
} from "./art-pieces";
import { IconSheet } from "./icon-sheet";

// The whole art system on one page (spec 0021, AC-11): the page the owner
// judges the art on. Pictures come in pairs, the dark version on the dark
// ground and the light version on paper, whatever the page's own theme.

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

type Part = keyof ArtCopy["parts"];

/** The parts of the page, in order. Each is a section with this id. */
export const parts = [
  "emblems",
  "built",
  "seen",
  "cards",
  "process",
  "numbers",
  "states",
  "frames",
  "icons",
  "maps",
  "logo",
] as const satisfies readonly Part[];

/** Half the page on a wide screen, as in a service page's hero. */
const pairSizes = "(min-width: 88rem) 39rem, (min-width: 64rem) 46vw, 92vw";

/** Skips the paint of a heavy group until it nears the screen. */
const offScreen =
  "[content-visibility:auto] [contain-intrinsic-block-size:auto_30rem]";

const grounds = ["dark", "light"] as const;

/**
 * The same thing on the dark ground and on paper: side by side, or one over
 * the other when it needs the whole width. Drawn anew for each ground, since
 * a copy would share its SVG ids.
 */
function BothGrounds({
  stacked = false,
  className,
  children,
}: {
  stacked?: boolean;
  /** Of each ground. */
  className?: string;
  children: () => ReactNode;
}) {
  return (
    <div
      className={cn(
        "grid border border-line-subtle",
        !stacked && "lg:grid-cols-2",
      )}
    >
      {grounds.map((tone) => (
        <div
          key={tone}
          data-tone={tone}
          className={cn("min-w-0 bg-surface p-4 text-ink sm:p-8", className)}
        >
          {children()}
        </div>
      ))}
    </div>
  );
}

/** What a piece is called, its name in code, and what it is for. */
function Label({ words, code }: { words: PieceNote; code?: string }) {
  return (
    <figcaption className="flex flex-col gap-1">
      <div className="flex flex-wrap items-baseline gap-x-4">
        <Heading level={3} size="heading-4">
          {words.name}
        </Heading>
        {code ? (
          <bdi dir="ltr" className="text-small text-ink-muted">
            {code}
          </bdi>
        ) : null}
      </div>
      <p className="max-w-(--container-prose) text-body text-ink-muted">
        {words.note}
      </p>
    </figcaption>
  );
}

function Figure({
  words,
  code,
  className,
  children,
  ...data
}: {
  words: PieceNote;
  code?: string;
  className?: string;
  children: ReactNode;
  [data: `data-${string}`]: string;
}) {
  return (
    <figure className={cn("flex min-w-0 flex-col gap-5", className)} {...data}>
      <Label words={words} code={code} />
      {children}
    </figure>
  );
}

/** One rendered piece, large, on both grounds. */
function Piece({ piece, copy }: { piece: RenderedName; copy: ArtCopy }) {
  return (
    <Figure
      words={copy.pieces[piece] ?? { name: piece, note: "" }}
      code={piece}
      data-art-preview={piece}
    >
      <BothGrounds>
        {() => (
          <ArtTrigger>
            <RenderedArt piece={piece} sizes={pairSizes} />
          </ArtTrigger>
        )}
      </BothGrounds>
    </Figure>
  );
}

const pieceList = (pieces: readonly RenderedName[], copy: ArtCopy) => (
  <div className="flex flex-col gap-20">
    {pieces.map((piece) => (
      <Piece key={piece} piece={piece} copy={copy} />
    ))}
  </div>
);

function Emblems({ copy }: { copy: ArtCopy }) {
  return (
    <div className="flex flex-col gap-20">
      <LevelSwitch copy={copy} />
      {emblems.map((piece) => (
        <Figure
          key={piece}
          words={copy.pieces[piece] ?? { name: piece, note: "" }}
          code={piece}
          data-art-preview={piece}
        >
          <BothGrounds>
            {() => (
              <ArtTrigger>
                <DoorEmblem piece={piece} sizes={pairSizes} />
              </ArtTrigger>
            )}
          </BothGrounds>
        </Figure>
      ))}
    </div>
  );
}

/** Every scene together, as wide as a card shows it, with its icon. */
function Cards({ copy }: { copy: ArtCopy }) {
  return (
    <BothGrounds stacked>
      {() => (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-4 md:gap-x-8">
          {doors.flatMap((door) =>
            scenes[door].map((piece) => (
              <li
                key={piece}
                data-card-preview={piece}
                className={cn(
                  "flex min-w-0 flex-col gap-3",
                  door === "seen" && "seen-accent",
                )}
              >
                <ArtTrigger>
                  <RenderedArt
                    piece={piece}
                    sizes="(min-width: 48rem) 18rem, 45vw"
                  />
                </ArtTrigger>
                <p className="flex items-center gap-3 text-small font-semibold">
                  <BrandIcon name={piece} />
                  {copy.pieces[piece]?.name}
                </p>
              </li>
            )),
          )}
        </ul>
      )}
    </BothGrounds>
  );
}

/** Each door's row at six, three and two steps. */
function Process({ copy }: { copy: ArtCopy }) {
  return (
    <div className="flex flex-col gap-20">
      {doors.map((door) => (
        <Figure
          key={door}
          words={copy.process[door]}
          code={`${door}-process`}
          data-process-preview={door}
        >
          <BothGrounds stacked className="flex flex-col gap-12">
            {() =>
              processSteps.map((count) => (
                <div key={count} className="flex flex-col gap-4">
                  <p className="text-small text-ink-muted">
                    {copy.steps(count)}
                  </p>
                  <ProcessArt steps={count} side={door} />
                </div>
              ))
            }
          </BothGrounds>
        </Figure>
      ))}
    </div>
  );
}

function Numbers({ copy, locale }: { copy: ArtCopy; locale: Locale }) {
  return (
    <div className="flex flex-col gap-20">
      <Figure words={copy.numbersInUse} data-numbers-preview="">
        <BothGrounds stacked>
          {() => <StatRow stats={previewCopy[locale].stats} locale={locale} />}
        </BothGrounds>
      </Figure>
      {pieceList(numbers, copy)}
    </div>
  );
}

function Frames({ copy }: { copy: ArtCopy }) {
  return (
    <div className="flex flex-col gap-20">
      <Figure words={copy.frames.sector}>
        <BothGrounds className="grid gap-6 sm:grid-cols-2">
          {() =>
            doors.map((door) => (
              // On its own ground the frame needs a ground to be cut from.
              <div key={door} className="bg-surface-raised p-4">
                <SectorFrame image={null} side={door} sizes="20rem" />
              </div>
            ))
          }
        </BothGrounds>
      </Figure>
      <Figure words={copy.frames.corner}>
        <BothGrounds>
          {() => (
            <div className="relative mx-auto max-w-80">
              <div className="aspect-[4/3] bg-surface-raised" />
              <CornerFacets sides={doors} />
            </div>
          )}
        </BothGrounds>
      </Figure>
      <Figure words={copy.frames.divider}>
        <BothGrounds>{() => <FacetDivider className="my-8" />}</BothGrounds>
      </Figure>
      {(["trim", "glass"] as const).map((tile) => (
        <Figure key={tile} words={copy.frames[tile]} code={tile}>
          <BothGrounds
            className={cn(
              "art-pattern min-h-72",
              tile === "trim" ? "art-pattern-trim" : "art-pattern-glass",
            )}
          >
            {() => null}
          </BothGrounds>
        </Figure>
      ))}
    </div>
  );
}

function LevelSwitch({ copy }: { copy: ArtCopy }) {
  return (
    <ArtLevelSwitch
      label={copy.levelLabel}
      note={copy.levelNote}
      names={copy.levels}
    />
  );
}

function Icons({ copy }: { copy: ArtCopy }) {
  return (
    <>
      <LevelSwitch copy={copy} />
      <BothGrounds stacked className="flex flex-col gap-12">
        {() => <IconSheet directions={copy.directions} copy={copy.iconSheet} />}
      </BothGrounds>
    </>
  );
}

/** Every registered country. */
function CountryMaps({ locale }: { locale: Locale }) {
  return (
    <BothGrounds stacked className="flex flex-col gap-24">
      {() =>
        Object.values(countryMaps).map((country) => (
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
        ))
      }
    </BothGrounds>
  );
}

/** A picture file, never through the image loader: what is served is shown. */
function Picture({
  src,
  width,
  height,
  className,
}: {
  src: string;
  width: number;
  height: number;
  className?: string;
}) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- the file itself, not CMS media
    <img
      src={src}
      alt=""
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
  copy: ArtCopy;
  brands: Record<Locale, string | null>;
}) {
  return (
    <div className="flex flex-col gap-20">
      {lockupVariants.map((variant) => (
        <Figure key={variant} words={copy.lockups[variant]}>
          <BothGrounds className="grid content-center gap-12 sm:grid-cols-2">
            {() =>
              locales.map((shown) => {
                const brand = brands[shown];
                return brand ? (
                  <div
                    key={shown}
                    lang={shown}
                    dir={shown === "ar" ? "rtl" : "ltr"}
                    data-lockup-preview={`${variant}-${shown}`}
                    className="flex min-w-0 items-center justify-center py-6"
                  >
                    <LogoLockup brand={brand} variant={variant} />
                  </div>
                ) : null;
              })
            }
          </BothGrounds>
        </Figure>
      ))}
      <div className="flex flex-col gap-8">
        <Heading level={3} size="heading-4">
          {copy.appIcons}
        </Heading>
        <ul className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:grid-cols-6">
          {appIcons.map(({ name, src, side }) => (
            <li key={name} data-icon-preview={name}>
              <figure className="flex flex-col gap-4">
                <div className="flex h-40 items-end">
                  <Picture
                    src={src}
                    width={side}
                    height={side}
                    // As a launcher that keeps only the safe zone cuts it.
                    className={cn(
                      "h-auto max-w-full",
                      name === "maskable" && "[clip-path:circle(40%)]",
                    )}
                  />
                </div>
                <figcaption className="text-small text-ink-muted">
                  {copy.appIconNotes[name]}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-8">
        <Heading level={3} size="heading-4">
          {copy.share}
        </Heading>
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
                  width={shareImageSize.width}
                  height={shareImageSize.height}
                  className="h-auto w-full border border-line-subtle"
                />
                <figcaption className="text-small text-ink-muted">
                  {`${copy.shareNotes[kind]} · ${copy.languages[locale]}`}
                </figcaption>
              </figure>
            )),
          )}
        </div>
      </div>
    </div>
  );
}

/** Every part of the page, each a titled section. */
export function ArtShowcase({
  locale,
  brands,
}: {
  locale: Locale;
  /** `brandShort` from site settings in both languages; null: not readable. */
  brands: Record<Locale, string | null>;
}) {
  const copy = artCopy[locale];
  const content: Record<Part, ReactNode> = {
    emblems: <Emblems copy={copy} />,
    built: pieceList(scenes.built, copy),
    seen: pieceList(scenes.seen, copy),
    cards: <Cards copy={copy} />,
    process: <Process copy={copy} />,
    numbers: <Numbers copy={copy} locale={locale} />,
    states: pieceList(states, copy),
    frames: <Frames copy={copy} />,
    icons: <Icons copy={copy} />,
    maps: <CountryMaps locale={locale} />,
    logo: <BrandOutputs copy={copy} brands={brands} />,
  };
  return parts.map((part) => (
    <Block key={part} id={part} title={copy.parts[part].title}>
      <p className="-mt-6 max-w-(--container-prose) text-body-lg text-ink-muted">
        {copy.parts[part].note}
      </p>
      {content[part]}
    </Block>
  ));
}
