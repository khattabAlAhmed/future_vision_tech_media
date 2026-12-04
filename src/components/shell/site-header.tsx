import { LanguageSwitch } from "@/components/i18n/language-switch";
import { Container } from "@/components/ui/container";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { cn } from "@/lib/cn";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { ctaTarget, sides } from "@/lib/nav/nav";

import { BrandLink } from "./brand-link";
import { HeaderDoor } from "./header-door";
import { MarketMenu } from "./market-menu";
import { QuoteButton, QuoteIconButton } from "./quote-cta";
import { getShellData } from "./shell-data";
import { SiteMenu } from "./site-menu";

/**
 * The one header on every page (spec 0009), rendered by the edition layout
 * from published site settings and services. Doors, the market control and
 * the small screen menu are native disclosures, so it all works as plain
 * HTML. Built to exactly `--header-h`; `absolute` without JavaScript, fixed
 * once the motion head script has run (globals.css, `.site-header`).
 */
export async function SiteHeader() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const { settings, services } = await getShellData(locale, market);

  // A door with no services for this edition renders nowhere (AC-6).
  const doors = services
    ? sides
        .filter((side) => services[side].length > 0)
        .map((side) => ({
          side,
          services: services[side],
          text: {
            name: ui.shell.door[side].name,
            hint: ui.shell.door[side].hint,
            intro: settings?.doors?.[side],
          },
        }))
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
    <header className="site-header border-b border-line-subtle bg-surface">
      <Container className="flex h-full items-center gap-4 lg:gap-8">
        <BrandLink
          edition={edition}
          settings={settings}
          homeLabel={ui.shell.home}
        />
        {doors.length > 0 ? (
          <nav
            aria-label={ui.shell.mainNav}
            className="hidden items-center gap-2 lg:flex"
          >
            {doors.map(({ side, text, services: list }) => (
              <HeaderDoor
                key={side}
                side={side}
                text={text}
                services={list}
                edition={edition}
              />
            ))}
          </nav>
        ) : null}
        <div className="ms-auto flex items-center gap-2 lg:gap-6">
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
                className="max-lg:hidden"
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
    </header>
  );
}
