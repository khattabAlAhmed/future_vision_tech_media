import { CaretDownIcon, CubeIcon, EyeIcon } from "@phosphor-icons/react/ssr";
import Link from "next/link";

import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { textLinkStyles } from "@/components/ui/text-link";
import { cn } from "@/lib/cn";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import type { Side } from "@/lib/nav/nav";

import type { NavServices } from "./shell-data";

export const doorIcons = { built: CubeIcon, seen: EyeIcon } as const;

export interface DoorText {
  name: string;
  hint: string;
  intro: string | null | undefined;
}

export function servicePath(edition: Edition, slug: string): string {
  return editionPath(edition, `/services/${slug}`);
}

/**
 * One door in the header (spec 0009, AC-3, AC-4): a native disclosure that
 * shares `name="site-door"` with the other door, so only one is open. The
 * open panel is a band across the header with the intro line and every
 * service of the door. Works with JavaScript off.
 */
export function HeaderDoor({
  side,
  text,
  services,
  edition,
}: {
  side: Side;
  text: DoorText;
  services: NavServices[Side];
  edition: Edition;
}) {
  return (
    <details name="site-door" data-door={side} className="group/door">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-2 text-ink select-none group-open/door:text-highlight [&::-webkit-details-marker]:hidden">
        <Icon icon={doorIcons[side]} className="text-highlight" />
        <span className="font-display text-body font-semibold">
          {text.name}
        </span>
        <span className="text-small text-ink-muted">{text.hint}</span>
        <Icon
          icon={CaretDownIcon}
          size="sm"
          className="text-ink-muted transition-transform duration-200 group-open/door:rotate-180"
        />
      </summary>
      <div className="absolute inset-x-0 top-full border-y border-line-subtle bg-surface-raised">
        <Container className="grid gap-8 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-16">
          {text.intro ? (
            <p className="max-w-(--container-prose) text-body-lg text-ink">
              {text.intro}
            </p>
          ) : null}
          <DoorServiceList
            services={services}
            edition={edition}
            className={cn(
              "max-h-[min(60vh,32rem)] overflow-y-auto",
              !text.intro && "lg:col-span-2",
            )}
          />
        </Container>
      </div>
    </details>
  );
}

/** A door's service links, in the doors' order. Shared with the menu. */
export function DoorServiceList({
  services,
  edition,
  className,
}: {
  services: NavServices[Side];
  edition: Edition;
  className?: string;
}) {
  return (
    <ul className={cn("flex flex-col", className)}>
      {services.map((service) => (
        <li key={service.slug} className="border-b border-line-subtle">
          <Link
            href={servicePath(edition, service.slug)}
            className={cn(
              textLinkStyles({ tone: "ink" }),
              "flex min-h-12 items-center py-2 font-display text-heading-4 no-underline hover:underline",
            )}
          >
            {service.title}
          </Link>
        </li>
      ))}
    </ul>
  );
}
