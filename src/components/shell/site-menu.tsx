import { CaretDownIcon, ListIcon } from "@phosphor-icons/react/ssr";
import type { ReactNode } from "react";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { MarketSwitch } from "@/components/i18n/market-switch";
import { MotionSwitch } from "@/components/motion/motion-switch";
import { motionSwitchText } from "@/components/motion/motion-switch-text";
import { Container } from "@/components/ui/container";
import { Icon } from "@/components/ui/icon";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition } from "@/lib/i18n/editions";
import type { Side } from "@/lib/nav/nav";

import { DoorServiceList, doorIcons, type DoorText } from "./header-door";
import type { NavServices } from "./shell-data";

/**
 * The menu below `lg` (spec 0009, AC-12), as plain HTML: a native
 * disclosure holding every door (name, hint, intro, service links), the CTA,
 * the language and market switches and the motion switch. It works as is
 * without JavaScript.
 */
export function SiteMenu({
  doors,
  edition,
  dictionary,
  cta,
  className,
}: {
  doors: { side: Side; text: DoorText; services: NavServices[Side] }[];
  edition: Edition;
  dictionary: Dictionary;
  cta: ReactNode;
  className?: string;
}) {
  const { ui } = dictionary;
  return (
    <details className={cn("group/menu", className)}>
      <summary className="flex size-11 cursor-pointer list-none items-center justify-center text-ink [&::-webkit-details-marker]:hidden">
        <Icon icon={ListIcon} size="lg" />
        <span className="sr-only">{ui.menu}</span>
      </summary>
      <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--header-h))] overflow-y-auto border-y border-line-subtle bg-surface-raised">
        <Container className="py-6">
          <nav aria-label={ui.shell.sheetNav} className="flex flex-col gap-8">
            {doors.length > 0 ? (
              <div className="border-t border-line-subtle">
                {doors.map(({ side, text, services }) => (
                  <details
                    key={side}
                    data-door={side}
                    className="group/door border-b border-line-subtle"
                  >
                    <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3 text-ink [&::-webkit-details-marker]:hidden">
                      <Icon icon={doorIcons[side]} className="text-highlight" />
                      <span className="font-display text-heading-4 font-semibold">
                        {text.name}
                      </span>
                      <span className="text-small text-ink-muted">
                        {text.hint}
                      </span>
                      <Icon
                        icon={CaretDownIcon}
                        size="sm"
                        className="ms-auto text-ink-muted transition-transform duration-200 group-open/door:rotate-180"
                      />
                    </summary>
                    <div className="flex flex-col gap-4 pb-6">
                      {text.intro ? (
                        <p className="text-body text-ink-muted">{text.intro}</p>
                      ) : null}
                      <DoorServiceList services={services} edition={edition} />
                    </div>
                  </details>
                ))}
              </div>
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
              <ThemeToggle text={ui.theme} showLabel />
            </div>
            <MotionSwitch text={motionSwitchText(ui.motion)} />
          </nav>
        </Container>
      </div>
    </details>
  );
}
