"use client";

import { CaretDownIcon, CubeIcon, EyeIcon } from "@phosphor-icons/react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Dialog } from "@/components/ui/dialog";
import { Icon } from "@/components/ui/icon";

/** What the sheet gets per door: names and links only, never image data. */
export interface SheetDoor {
  side: "built" | "seen";
  name: string;
  hint: string;
  intro: string | null;
  overview: { href: string; label: string } | null;
  services: { href: string; title: string; index: string }[];
}

const icons = { built: CubeIcon, seen: EyeIcon } as const;

/**
 * The menu sheet (spec 0009, AC-12): the existing `Dialog` sheet at the
 * inline end, focus trapped, closed by Escape, the close button or a page
 * change, with focus back on the menu summary. Doors are native disclosures.
 */
export function MobileSheet({
  title,
  doors,
  isOpen,
  onOpenChange,
  children,
}: {
  title: string;
  doors: SheetDoor[];
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  children: ReactNode;
}) {
  return (
    <Dialog
      title={title}
      variant="sheet"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    >
      <nav aria-label={title} className="flex flex-col gap-8 text-ink">
        {doors.length > 0 ? (
          <div className="border-t border-line-subtle">
            {doors.map((door) => (
              <details
                key={door.side}
                name="sheet-door"
                data-door={door.side}
                className="group/door border-b border-line-subtle"
              >
                <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-3 [&::-webkit-details-marker]:hidden">
                  <Icon icon={icons[door.side]} className="text-highlight" />
                  <span className="font-display text-heading-2 font-semibold">
                    {door.name}
                  </span>
                  <span className="text-small text-ink-muted">{door.hint}</span>
                  <Icon
                    icon={CaretDownIcon}
                    size="sm"
                    className="ms-auto text-ink-muted transition-transform duration-200 group-open/door:rotate-180"
                  />
                </summary>
                <div className="flex flex-col gap-4 pb-6">
                  {door.intro ? (
                    <p className="text-body text-ink-muted">{door.intro}</p>
                  ) : null}
                  <ul>
                    {door.services.map((service) => (
                      <li key={service.href}>
                        <Link
                          href={service.href}
                          onClick={() => onOpenChange(false)}
                          className="flex min-h-11 items-baseline gap-4 py-2 text-ink hover:text-highlight"
                        >
                          <span
                            aria-hidden="true"
                            className="w-6 shrink-0 text-caption text-highlight tabular-nums"
                          >
                            {service.index}
                          </span>
                          <span className="text-body-lg">{service.title}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  {door.overview ? (
                    <Link
                      href={door.overview.href}
                      onClick={() => onOpenChange(false)}
                      className="inline-flex min-h-11 items-center font-semibold text-link underline underline-offset-[0.2em]"
                    >
                      {door.overview.label}
                    </Link>
                  ) : null}
                </div>
              </details>
            ))}
          </div>
        ) : null}
        {children}
      </nav>
    </Dialog>
  );
}
