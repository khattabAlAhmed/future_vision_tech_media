import Link from "next/link";

import { SanityImage } from "@/components/media/sanity-image";
import { Container } from "@/components/ui/container";
import { MediaFrame } from "@/components/ui/media-frame";
import { SpriteIcon } from "@/components/ui/sprite";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import { formatNumber } from "@/lib/i18n/format";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";

import type { NavServices } from "./shell-data";

/** How many services get a preview in the open door (spec 0009, AC-3). */
export const doorPreviewCount = 8;

/** A preview shows at most 28rem wide: one file per screen density. */
const previewWidths = [640, 960, 1440];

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
      <SpriteIcon name={side} className="text-highlight" />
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
            "flex min-h-11 items-center gap-2 select-none group-open/door:text-highlight",
            overview ? "min-w-11 justify-center" : "px-2",
          )}
        >
          {overview ? <span className="sr-only">{text.open}</span> : label}
          <SpriteIcon name="caret" size="sm" className="shell-caret" />
        </summary>
        <div className="door-panel shell-panel">
          <Container className="door-columns">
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
                  <SpriteIcon name="arrow-out" className="rtl:-scale-x-100" />
                </Link>
              ) : null}
            </div>
            <div
              role="region"
              aria-label={text.name}
              tabIndex={0}
              className="door-services"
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
                  className="door-preview-item"
                >
                  <MediaFrame ratio="4/3" facet>
                    {service.coverImage?.image?.asset ? (
                      <SanityImage
                        image={service.coverImage}
                        ratio="4/3"
                        sizes="(min-width: 64rem) 28rem, 0px"
                        widths={previewWidths}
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

/**
 * A door's service links, numbered, in the doors' order. Shared with the
 * menu. The look is `.door-list` (globals.css), not a class list per row.
 */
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
        "door-list",
        columns && services.length > 5 && "xl:grid-cols-2 xl:gap-x-8",
        className,
      )}
    >
      {services.map((service, index) => (
        <li key={service.slug} data-i={index}>
          <Link href={servicePath(edition, service.slug)}>
            <span aria-hidden="true">{serviceIndex(locale, index)}</span>
            <span>{service.title}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
