import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { MarketSwitch } from "@/components/i18n/market-switch";
import { MotionSwitch } from "@/components/motion/motion-switch";
import { motionSwitchText } from "@/components/motion/motion-switch-text";
import { Container } from "@/components/ui/container";
import { SpriteIcon } from "@/components/ui/sprite";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";

import {
  DoorServiceList,
  serviceIndex,
  servicePath,
  type DoorData,
} from "./header-door";
import { MobileMenu } from "./mobile-menu";
import type { SheetDoor } from "./mobile-sheet";

/**
 * The menu wherever the full nav does not fit (spec 0009, AC-12). As plain HTML it is a native
 * disclosure holding every door (name, hint, intro, service links), the CTA,
 * the switches and the motion switch, so it works without JavaScript.
 * `MobileMenu` turns a press on it into the sheet, which gets the same
 * content: names and links only, never image data.
 */
export function SiteMenu({
  doors,
  links = [],
  edition,
  locale,
  dictionary,
  cta,
  className,
  "data-site-menu": siteMenu,
}: {
  "data-site-menu"?: boolean;
  doors: DoorData[];
  /** Fixed pages from the nav list, already filtered and labelled. */
  links?: readonly { id: string; href: string; label: string }[];
  edition: Edition;
  locale: Locale;
  dictionary: Dictionary;
  cta: ReactNode;
  className?: string;
}) {
  const { ui } = dictionary;

  const extras = (
    <>
      {links.length > 0 ? (
        <ul className="-mt-4 border-b border-line-subtle">
          {links.map((link) => (
            <li key={link.id}>
              <Link href={link.href} className="menu-link">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {cta}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
        <LanguageSwitch
          className={cn(
            textLinkStyles({ size: "small" }),
            "inline-flex min-h-11 items-center",
          )}
        />
        <MarketSwitch />
      </div>
      <ThemeToggle text={ui.theme} showLabel />
      <MotionSwitch text={motionSwitchText(ui.motion)} />
    </>
  );

  const sheetDoors: SheetDoor[] = doors.map(
    ({ side, text, services, overview }) => ({
      side,
      name: text.name,
      hint: text.hint,
      intro: text.intro ?? null,
      overview: overview ? { href: overview, label: text.viewAll } : null,
      services: services.map((service, index) => ({
        href: servicePath(edition, service.slug),
        title: service.title,
        index: serviceIndex(locale, index),
      })),
    }),
  );

  return (
    <MobileMenu
      title={ui.shell.sheetNav}
      doors={sheetDoors}
      extras={extras}
      className={className}
      data-site-menu={siteMenu}
    >
      <details className="group/menu">
        <summary className="flex size-11 items-center justify-center">
          <SpriteIcon name="list" />
          <span className="sr-only">{ui.menu}</span>
        </summary>
        <div className="shell-panel max-h-[calc(100dvh-var(--header-h))] overflow-y-auto">
          <Container className="py-6">
            <nav aria-label={ui.shell.sheetNav} className="flex flex-col gap-8">
              {doors.length > 0 ? (
                <div className="border-t border-line-subtle">
                  {doors.map(({ side, text, services }) => (
                    <details
                      key={side}
                      data-door={side}
                      className="border-b border-line-subtle"
                    >
                      <summary className="flex min-h-14 items-center gap-3 py-3">
                        <SpriteIcon name={side} className="text-highlight" />
                        <span className="font-display text-heading-4 font-semibold">
                          {text.name}
                        </span>
                        <span className="text-small text-ink-muted">
                          {text.hint}
                        </span>
                        <SpriteIcon
                          name="caret"
                          size="sm"
                          className="shell-caret ms-auto"
                        />
                      </summary>
                      <div className="flex flex-col gap-4 pb-6">
                        {text.intro ? (
                          <p className="text-body text-ink-muted">
                            {text.intro}
                          </p>
                        ) : null}
                        <DoorServiceList
                          services={services}
                          edition={edition}
                          locale={locale}
                        />
                      </div>
                    </details>
                  ))}
                </div>
              ) : null}
              {extras}
            </nav>
          </Container>
        </div>
      </details>
    </MobileMenu>
  );
}
