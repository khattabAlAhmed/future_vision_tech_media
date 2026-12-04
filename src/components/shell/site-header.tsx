import { LanguageSwitch } from "@/components/i18n/language-switch";
import { Container } from "@/components/ui/container";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import { ctaTarget, doorItem, sides } from "@/lib/nav/nav";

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
 * Built to exactly `--header-h`; `absolute` without JavaScript, fixed once
 * the motion head script has run (globals.css, `.site-header`).
 */
export async function SiteHeader() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const { settings, services } = await getShellData(locale, market);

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
    <header id={headerId} className="site-header">
      <div className="site-header-bar">
        <Container className="flex h-full items-center gap-4 lg:gap-8">
          <BrandLink
            edition={edition}
            settings={settings}
            homeLabel={ui.shell.home}
          />
          {doors.length > 0 ? (
            <nav
              aria-label={ui.shell.mainNav}
              className="hidden items-center gap-1 lg:flex"
            >
              {doors.map((door) => (
                <HeaderDoor
                  key={door.side}
                  door={door}
                  edition={edition}
                  locale={locale}
                />
              ))}
            </nav>
          ) : null}
          <div className="ms-auto flex items-center gap-1 lg:gap-4">
            <MarketMenu
              locale={locale}
              market={market}
              dictionary={dictionary}
              className="hidden lg:block"
            />
            <LanguageSwitch
              className={cn(
                textLinkStyles({ size: "small" }),
                "hidden min-h-11 items-center px-2 lg:inline-flex",
              )}
            />
            <ThemeToggle text={ui.theme} />
            {cta ? (
              <>
                <QuoteButton
                  target={cta}
                  label={ui.shell.cta.label}
                  className="ms-2 max-lg:hidden"
                />
                <QuoteIconButton
                  target={cta}
                  label={ui.shell.cta.label}
                  newTabLabel={ui.opensInNewTab}
                  className="lg:hidden"
                />
              </>
            ) : null}
            <SiteMenu
              doors={doors}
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
              className="lg:hidden"
            />
          </div>
        </Container>
      </div>
      <ShellEnhance headerId={headerId} />
    </header>
  );
}
