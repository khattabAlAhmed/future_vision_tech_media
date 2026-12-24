import type { ReactNode } from "react";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { BrandIcon, ServiceGlyph } from "@/components/brand/icons/brand-icon";
import {
  brandIcons,
  doorIcons,
  iconShapes,
  interfaceIcons,
  topicIcons,
  type IconName,
} from "@/components/brand/icons/shapes";
import {
  AssistantIcon,
  assistantStates,
  FailedIcon,
  LoaderIcon,
  SendingIcon,
  SentIcon,
} from "@/components/brand/icons/state-icon";
import type { StateIconName } from "@/components/brand/icons/state-shapes";
import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Heading } from "@/components/ui/heading";
import { builtServiceGlyphs, seenServiceGlyphs } from "@/lib/brand/glyph-names";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/editions";

import { previewCopy, type PreviewCopy } from "../fixtures";
import { IconSizes } from "./icon-preview";

// The icon sheet (spec 0021.2): every icon at each size it is used at, with
// the accent of both worlds, then in the places a visitor meets it. The
// lists are the family's own, so a new icon shows here by itself.

const directions = ["ltr", "rtl"] as const;

type SheetCopy = PreviewCopy["art"]["iconSheet"];

/** Skips the paint of a group until it nears the screen. */
const offScreen =
  "[content-visibility:auto] [contain-intrinsic-block-size:auto_30rem]";

export const iconGroups = [
  { id: "doors", names: doorIcons },
  { id: "brand", names: brandIcons },
  { id: "built", names: builtServiceGlyphs.map(({ value }) => value) },
  { id: "seen", names: seenServiceGlyphs.map(({ value }) => value) },
  { id: "topics", names: topicIcons },
  { id: "interface", names: interfaceIcons },
] as const satisfies readonly { id: string; names: readonly IconName[] }[];

function Sizes({ name }: { name: IconName }) {
  return (
    <span className="flex items-end justify-center gap-4">
      <IconSizes name={name} />
    </span>
  );
}

function Cell({ name }: { name: IconName }) {
  return (
    <li
      data-icon-sheet={name}
      className="-ms-px -mt-px flex flex-col items-center gap-5 border border-line-subtle p-5 text-ink"
    >
      <Sizes name={name} />
      {iconShapes[name].accent ? (
        <span className="seen-accent">
          <Sizes name={name} />
        </span>
      ) : null}
      <bdi dir="ltr" className="mt-auto text-small text-ink-muted">
        {name}
      </bdi>
    </li>
  );
}

function SubTitle({ children }: { children: ReactNode }) {
  return (
    <Heading level={3} size="heading-3">
      {children}
    </Heading>
  );
}

/** The icons where a visitor meets them, on one row each. */
function InUse({ copy }: { copy: SheetCopy }) {
  return (
    <div className="grid items-start gap-8 lg:grid-cols-3">
      <div className="flex flex-wrap items-center gap-4">
        <button type="button" className={buttonStyles()}>
          <FacetLayer />
          <span>{copy.use.quote}</span>
          <BrandIcon name="arrow" />
        </button>
        <button
          type="button"
          className={buttonStyles({ variant: "secondary" })}
        >
          <FacetLayer />
          <BrandIcon name="email" />
          <span>{copy.use.email}</span>
        </button>
        <button type="button" className={buttonStyles({ variant: "ghost" })}>
          <span>{copy.use.menu}</span>
          <BrandIcon name="caret" size="xs" />
        </button>
      </div>
      <ul className="border-t border-line-subtle">
        {doorIcons.map((door) => (
          <li
            key={door}
            data-door={door}
            className="flex min-h-16 items-center gap-3 border-b border-line-subtle py-3 text-ink"
          >
            <BrandIcon name={door} />
            <span className="font-display text-heading-3 font-semibold">
              {copy.use.doors[door]}
            </span>
            <BrandIcon
              name="caret"
              size="xs"
              mirror
              className="ms-auto -rotate-90 text-ink-muted"
            />
          </li>
        ))}
      </ul>
      <ul className="grid gap-px border border-line-subtle bg-line-subtle sm:grid-cols-2">
        {(["system", "film"] as const).map((service) => (
          <li
            key={service}
            className={cn(
              "flex flex-col gap-4 bg-surface p-5 text-ink",
              service === "film" && "seen-accent",
            )}
          >
            <ServiceGlyph
              glyph={service}
              side={service === "film" ? "seen" : "built"}
              size="md"
            />
            <span className="text-heading-4 font-semibold">
              {copy.use.services[service]}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

const states = (
  copy: SheetCopy,
): readonly { name: StateIconName; icon: ReactNode }[] => [
  { name: "sending", icon: <SendingIcon /> },
  { name: "sent", icon: <SentIcon label={copy.sentLabel} /> },
  { name: "failed", icon: <FailedIcon /> },
  { name: "loader", icon: <LoaderIcon /> },
  ...assistantStates.map((state) => ({
    name: `assistant-${state}` as const,
    icon: <AssistantIcon state={state} />,
  })),
];

export function IconSheet({ locale }: { locale: Locale }) {
  const { directions: labels, iconSheet: copy } = previewCopy[locale].art;
  return (
    <>
      <p className="max-w-(--container-prose) text-body text-ink-muted">
        {copy.note}
      </p>
      {directions.map((dir) => (
        <div
          key={dir}
          dir={dir}
          className={cn(
            "flex min-w-0 flex-col gap-12",
            // A left to right sample inside the Arabic page: `rtl:` reads the
            // page round it too, which never happens on a real page.
            dir === "ltr" && "[&_[data-icon]]:[scale:none]",
          )}
        >
          <p className="text-caption text-ink-muted">{labels[dir]}</p>
          <div className="flex flex-col gap-8">
            <SubTitle>{copy.use.title}</SubTitle>
            <InUse copy={copy} />
          </div>
          {iconGroups.map(({ id, names }) => (
            <div key={id} className={cn("flex flex-col gap-8", offScreen)}>
              <SubTitle>{copy.groups[id]}</SubTitle>
              <ul className="grid grid-cols-[repeat(auto-fill,minmax(11.5rem,1fr))] ps-px pt-px">
                {names.map((name) => (
                  <Cell key={name} name={name} />
                ))}
              </ul>
            </div>
          ))}
        </div>
      ))}
      <div className={cn("flex flex-col gap-8", offScreen)}>
        <SubTitle>{copy.states}</SubTitle>
        <ul className="grid gap-px border border-line-subtle bg-line-subtle sm:grid-cols-2 lg:grid-cols-4">
          {states(copy).map(({ name, icon }) => (
            <li
              key={name}
              data-state-sheet={name}
              className="flex flex-col items-center gap-6 bg-surface p-6 text-ink"
            >
              <ArtTrigger className="flex min-h-28 items-center">
                {icon}
              </ArtTrigger>
              <bdi dir="ltr" className="text-small text-ink-muted">
                {name}
              </bdi>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
