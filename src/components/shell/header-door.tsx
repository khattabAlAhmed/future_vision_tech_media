import { CaretDownIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Glyph } from "@/components/brand/glyph";
import { SanityImage } from "@/components/media/sanity-image";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { MediaFrame } from "@/components/ui/media-frame";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/i18n/format";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";

import type { NavServices } from "./shell-data";

/** How many services get a preview in the open door (spec 0009, AC-3). */
export const doorPreviewCount = 8;

export interface DoorText {
  name: string;
  hint: string;
  intro: string | null | undefined;
  /** `ui.shell.door.open(name)`: the toggle's name when the label is a link. */
  open: string;
  /** `ui.shell.door.viewAll(name)`. */
  viewAll: string;
}

export interface DoorData {
  side: Side;
  text: DoorText;
  services: NavServices[Side];
  /** The door's overview page, once feature 11 adds it (AC-5). */
  overview?: string;
}

export function servicePath(edition: Edition, slug: string): string {
  return editionPath(edition, `/services/${slug}`);
}

/** Two digit index shown beside a service ("01"), Latin digits in both languages. */
export function serviceIndex(locale: Locale, index: number): string {
  return formatNumber(locale, index + 1).padStart(2, "0");
}

/**
 * One door in the header (spec 0009, AC-3 to AC-5): a native disclosure that
 * shares `name="site-door"` with the other door, so only one is open. The
 * open panel is a band across the page: the door's name and intro, every
 * service as a numbered link, and (from `lg`) a preview of the service under
 * the pointer or focus, picked by CSS alone (`.door-panel` in globals.css).
 * Works with JavaScript off; preview images load only once the door opens.
 */
export function HeaderDoor({
  door,
  edition,
  locale,
  hintClassName,
}: {
  door: DoorData;
  edition: Edition;
  locale: Locale;
  /** Hides the hint where the bar has no room for it. */
  hintClassName?: string;
}) {
  const { side, text, services, overview } = door;
  const label = (
    <>
      <Glyph name={side} className="text-highlight" />
      <span className="font-display text-body font-semibold whitespace-nowrap">
        {text.name}
      </span>
      <span
        className={cn(
          "text-small whitespace-nowrap text-ink-muted",
          hintClassName,
        )}
      >
        {text.hint}
      </span>
    </>
  );
  const caret = (
    <Icon
      icon={CaretDownIcon}
      size="sm"
      className="text-ink-muted transition-transform duration-200 group-open/door:rotate-180"
    />
  );
  const previews = services.slice(0, doorPreviewCount);

  return (
    <div data-door={side} className="flex items-center">
      {overview ? (
        <Link
          href={overview}
          className="flex min-h-11 items-center gap-2 ps-2 text-ink hover:text-highlight"
        >
          {label}
        </Link>
      ) : null}
      <details name="site-door" data-door={side} className="group/door door">
        <summary
          className={cn(
            "flex min-h-11 cursor-pointer list-none items-center gap-2 text-ink select-none group-open/door:text-highlight [&::-webkit-details-marker]:hidden",
            overview ? "min-w-11 justify-center" : "px-2",
          )}
        >
          {overview ? <span className="sr-only">{text.open}</span> : label}
          {caret}
        </summary>
        <div className="door-panel absolute inset-x-0 top-full border-y border-line-subtle bg-surface-raised">
          <Container className="grid gap-10 py-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)_minmax(0,4fr)] lg:gap-12 lg:py-14">
            <div className="flex flex-col gap-5">
              <p
                aria-hidden="true"
                className="font-display text-display-2 leading-none text-highlight"
              >
                {text.name}
              </p>
              {text.intro ? (
                <p className="max-w-[28rem] text-body-lg text-ink-muted">
                  {text.intro}
                </p>
              ) : null}
              {overview ? (
                <Link
                  href={overview}
                  className={cn(
                    textLinkStyles({ tone: "ink" }),
                    "mt-2 inline-flex min-h-11 w-fit items-center gap-2 font-semibold",
                  )}
                >
                  {text.viewAll}
                  <Glyph name="arrow-out" size="sm" />
                </Link>
              ) : null}
            </div>
            <div
              role="region"
              aria-label={text.name}
              tabIndex={0}
              className="max-h-[min(60vh,32rem)] overflow-y-auto focus-visible:outline-2 focus-visible:outline-focus"
            >
              <DoorServiceList
                services={services}
                edition={edition}
                locale={locale}
                columns
              />
            </div>
            <div className="door-preview hidden lg:grid">
              {previews.map((service, index) => (
                <div
                  key={service.slug}
                  data-i={index}
                  className="door-preview-item flex flex-col gap-4 [grid-area:1/1]"
                >
                  <MediaFrame ratio="4/3" facet>
                    {service.coverImage?.image?.asset ? (
                      <SanityImage
                        image={service.coverImage}
                        ratio="4/3"
                        sizes="(min-width: 64rem) 28rem, 0px"
                        alt=""
                      />
                    ) : null}
                  </MediaFrame>
                  {service.summary ? (
                    <p className="text-small text-ink-muted">
                      {service.summary}
                    </p>
                  ) : null}
                </div>
              ))}
            </div>
          </Container>
        </div>
      </details>
    </div>
  );
}

/** A door's service links, numbered, in the doors' order. Shared with the menu. */
export function DoorServiceList({
  services,
  edition,
  locale,
  columns = false,
  className,
}: {
  services: readonly { slug: string; title: string }[];
  edition: Edition;
  locale: Locale;
  /** Two columns from `xl` when the list is long (the header panel). */
  columns?: boolean;
  className?: string;
}) {
  return (
    <ul
      className={cn(
        "grid",
        columns && services.length > 5 && "xl:grid-cols-2 xl:gap-x-8",
        className,
      )}
    >
      {services.map((service, index) => (
        <li
          key={service.slug}
          data-i={index}
          className="border-b border-line-subtle"
        >
          <Link
            href={servicePath(edition, service.slug)}
            className="group/link flex min-h-12 items-baseline gap-4 py-3 text-ink"
          >
            <span
              aria-hidden="true"
              className="w-6 shrink-0 text-caption text-highlight tabular-nums"
            >
              {serviceIndex(locale, index)}
            </span>
            <span className="font-display text-heading-4 transition-colors duration-200 group-hover/link:text-highlight">
              {service.title}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
