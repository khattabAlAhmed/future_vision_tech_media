import { ListIcon } from "@phosphor-icons/react/ssr";

import { Glyph } from "@/components/brand/glyph";
import { LanguageSwitch } from "@/components/i18n/language-switch";
import { Container } from "@/components/ui/container";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Icon } from "@/components/ui/icon";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import Link from "next/link";

import { available, ctaTarget, doorItem, navFor, sides } from "@/lib/nav/nav";

import { BrandLink } from "./brand-link";
import { HeaderDoor, type DoorData } from "./header-door";
import { MarketMenu } from "./market-menu";
import { QuoteButton, QuoteIconButton } from "./quote-cta";
import { getShellData } from "./shell-data";
import { ShellEnhance } from "./shell-enhance";
import { SiteMenu } from "./site-menu";

const headerId = "site-header";

/**
 * The one header on every page (spec 0009), rendered by the edition layout
 * from published site settings and services. Doors, the market control and
 * the small screen menu are native disclosures, so it all works as plain
 * HTML; `ShellEnhance` adds the scroll states and the close behaviour.
 *
 * What the bar holds follows its own width in rem, not the screen's, so it
 * answers to larger text too: the full nav from `--container-nav`, the menu
 * below it. In the full nav the brand drops its trade line, because the door
 * hints say the same words. Labels never wrap.
 *
 * Built to exactly `--header-h`; `absolute` without JavaScript, fixed once
 * the motion head script has run (globals.css, `.site-header`).
 */
export async function SiteHeader() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const { settings, services, present } = await getShellData(locale, market);

  // A door with no services for this edition renders nowhere (AC-6).
  const doors: DoorData[] = services
    ? sides
        .filter((side) => services[side].length > 0)
        .map((side) => {
          const name = ui.shell.door[side].name;
          const overview = doorItem(side, market);
          return {
            side,
            services: services[side],
            overview: overview
              ? editionPath(edition, overview.path)
              : undefined,
            text: {
              name,
              hint: ui.shell.door[side].hint,
              intro: settings?.doors?.[side],
              open: ui.shell.door.open(name),
              viewAll: ui.shell.door.viewAll(name),
            },
          };
        })
    : [];

  // Fixed pages beside the doors (the nav list, spec 0009 AC-2), only when
  // their content exists (spec 0013, AC-5).
  const links = navFor("header", "company", market, available(present)).map(
    (item) => ({
      id: item.id,
      href: editionPath(edition, item.path),
      label: ui.shell.nav[item.label] ?? item.label,
    }),
  );

  // The Saudi editions carry one more link, so their hints need a wider bar.
  const hintClassName =
    links.length > 2 ? "@max-nav-wide/header:hidden" : undefined;

  const cta = ctaTarget({
    whatsapp: settings?.whatsapp,
    edition,
    market,
    message: ui.shell.cta.message,
  });
  if (!cta)
    console.error(
      "The header has no quote target: no contact page and no WhatsApp number.",
    );

  return (
    <header id={headerId} className="site-header @container/header">
      <div className="site-header-bar">
        <Container className="flex h-full items-center gap-2 @nav/header:gap-5 @nav-wide/header:gap-8">
          <BrandLink
            edition={edition}
            settings={settings}
            homeLabel={ui.shell.home}
          />
          {doors.length > 0 || links.length > 0 ? (
            <nav
              aria-label={ui.shell.mainNav}
              className="hidden shrink-0 items-center @nav/header:flex @nav-wide/header:gap-1"
            >
              {doors.map((door) => (
                <HeaderDoor
                  key={door.side}
                  door={door}
                  edition={edition}
                  locale={locale}
                  hintClassName={hintClassName}
                />
              ))}
              {links.map((link) => (
                <Link
                  key={link.id}
                  href={link.href}
                  className="flex min-h-11 items-center px-2.5 font-display text-body font-semibold whitespace-nowrap text-ink hover:text-highlight @nav-wide/header:px-3"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          ) : null}
          <div className="ms-auto flex shrink-0 items-center gap-1 @nav-wide/header:gap-3">
            <MarketMenu
              locale={locale}
              market={market}
              dictionary={dictionary}
              className="hidden @nav/header:block"
            />
            <LanguageSwitch
              className={cn(
                textLinkStyles({ size: "small" }),
                "hidden min-h-11 items-center px-2 whitespace-nowrap @nav/header:inline-flex",
              )}
            />
            {/* On the narrowest screens, or with very large text, the toggle and
                then the quote icon step into the menu, which holds both
                (WCAG 1.4.10). */}
            <ThemeToggle
              text={ui.theme}
              className="@max-[23rem]/header:hidden"
            />
            {cta ? (
              <>
                <QuoteButton
                  target={cta}
                  label={ui.shell.cta.label}
                  className="ms-2 shrink-0 whitespace-nowrap @max-3xl/header:hidden"
                />
                <QuoteIconButton
                  target={cta}
                  label={ui.shell.cta.label}
                  newTabLabel={ui.opensInNewTab}
                  className="@max-[15rem]/header:hidden @3xl/header:hidden"
                />
              </>
            ) : null}
            <SiteMenu
              data-site-menu
              doors={doors}
              links={links}
              edition={edition}
              locale={locale}
              dictionary={dictionary}
              cta={
                cta ? (
                  <QuoteButton
                    target={cta}
                    label={ui.shell.cta.label}
                    className="w-full"
                  />
                ) : null
              }
              className="@nav/header:hidden"
            />
          </div>
        </Container>
      </div>
      {/*
       * The facet island (AC-11): rendered here, hidden until the full layer
       * sets data-header="island". Never adds or removes nodes.
       */}
      <div className="site-island">
        <span className="site-island-box facet facet-lg absolute inset-0 [--facet-border:var(--line-subtle)] [--facet-fill:var(--surface-raised)]">
          <FacetLayer />
        </span>
        <div className="site-island-controls relative flex items-center gap-1 p-1.5">
          <BrandLink
            edition={edition}
            settings={settings}
            homeLabel={ui.shell.home}
            compact
          />
          {doors.map(({ side, text }) => (
            <button
              key={side}
              type="button"
              data-island-door={side}
              data-door={side}
              aria-label={ui.shell.door.chip(text.name)}
              className="island-chip relative hidden size-11 cursor-pointer items-center justify-center text-highlight hover:bg-surface @nav/header:flex"
            >
              <Glyph name={side} />
              <span aria-hidden="true" className="island-chip-label">
                {text.name}
              </span>
            </button>
          ))}
          {cta ? (
            <QuoteIconButton
              target={cta}
              label={ui.shell.cta.label}
              newTabLabel={ui.opensInNewTab}
              className="@nav/header:hidden"
            />
          ) : null}
          <button
            type="button"
            data-island-menu
            aria-label={ui.menu}
            className="island-chip relative flex size-11 cursor-pointer items-center justify-center text-ink hover:bg-surface"
          >
            <Icon icon={ListIcon} size="lg" />
            <span aria-hidden="true" className="island-chip-label">
              {ui.menu}
            </span>
          </button>
        </div>
        <span aria-hidden="true" className="site-island-progress" />
      </div>
      <ShellEnhance headerId={headerId} />
    </header>
  );
}
