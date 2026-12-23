import Link from "next/link";
import type { ReactNode } from "react";

import { LanguageSwitch } from "@/components/i18n/language-switch";
import { MarketSwitch } from "@/components/i18n/market-switch";
import { MotionSwitch } from "@/components/motion/motion-switch";
import { motionSwitchText } from "@/components/motion/motion-switch-text";
import { Container } from "@/components/ui/container";
import { Reveal } from "@/components/motion/reveal";
import { FacetDivider } from "@/components/ui/facet-divider";
import { StatRow } from "@/components/ui/stat-row";
import { textLinkStyles } from "@/components/ui/text-link";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { cn } from "@/lib/cn";
import { mailtoHref, telHref, whatsappHref } from "@/lib/contact";
import { getEdition } from "@/lib/i18n/current";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editionPath } from "@/lib/i18n/paths";
import { available, navFor, sides, splitHeadline } from "@/lib/nav/nav";
import { buildStats } from "@/lib/stats";

import { servicePath } from "./header-door";
import { copyrightYear, getShellData } from "./shell-data";
import { SocialLinks } from "./social-links";

const linkClass = cn(
  textLinkStyles({ tone: "ink", size: "small" }),
  "inline-flex min-h-11 items-center no-underline hover:underline",
);

function Column({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <h2 className="text-caption text-ink-muted">{title}</h2>
      {children}
    </div>
  );
}

/**
 * The one footer on every page (spec 0009, AC-13), from published site
 * settings and services: the signature line, the shared numbers (the same
 * helper as home), the service columns, every contact channel and the
 * switches. A missing value drops only its own item; no link is ever `#`.
 * The address is the Yemen one on every edition.
 */
export async function SiteFooter() {
  const { edition, locale, market } = await getEdition();
  const dictionary = dictionaryFor(locale);
  const { ui } = dictionary;
  const { settings, services, present } = await getShellData(locale, market);
  const year = await copyrightYear();

  const headline = settings?.headline?.trim();
  const parts = headline ? splitHeadline(headline) : null;
  const numbers = buildStats(settings?.stats);

  const serviceColumns = services
    ? sides.filter((side) => services[side].length > 0)
    : [];
  const items = available(present);
  const company = navFor("footer", "company", market, items);
  const legal = navFor("footer", "legal", market, items);

  const email = settings?.email?.trim();
  const phone = settings?.phone?.trim();
  const whatsapp = settings?.whatsapp?.trim();
  const city = settings?.city?.trim();
  const brandFull = settings?.brandFull?.trim();
  const founded = settings?.foundedYear;
  const hasContact = Boolean(email || phone || whatsapp || city);
  const hasColumns = serviceColumns.length > 0 || company.length > 0;

  return (
    <footer
      data-tone="dark"
      className="art-pattern art-pattern-trim border-t border-line-subtle bg-surface text-ink"
    >
      <Container className="flex flex-col gap-16 py-section">
        {parts ? (
          <div className="flex flex-col gap-8">
            <Reveal
              as="p"
              stagger
              className="font-display text-display-1 wrap-break-word"
            >
              {parts.length === 2 ? (
                <>
                  <span data-door="built" className="block text-highlight">
                    {parts[0]}
                  </span>{" "}
                  <span data-door="seen" className="block text-highlight">
                    {parts[1]}
                  </span>
                </>
              ) : (
                <span className="block">{parts[0]}</span>
              )}
            </Reveal>
            <Reveal draw>
              <FacetDivider />
            </Reveal>
          </div>
        ) : null}

        {settings?.supportingLine || settings?.tagline || numbers ? (
          <div className="flex flex-col gap-8">
            {settings?.tagline ? (
              <p className="font-display text-heading-3 text-highlight">
                {settings.tagline}
              </p>
            ) : null}
            {settings?.supportingLine ? (
              <p className="max-w-(--container-prose) text-body-lg text-ink-muted">
                {settings.supportingLine}
              </p>
            ) : null}
            {numbers ? (
              <>
                <p className="text-small text-ink-muted">
                  {dictionary.proofLine(numbers)}
                </p>
                <StatRow stats={numbers} locale={locale} />
              </>
            ) : null}
          </div>
        ) : null}

        {hasColumns || hasContact ? (
          <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-4 lg:gap-x-fit-lg-12">
            {hasColumns ? (
              <nav
                aria-label={ui.shell.footerNav}
                className="grid gap-12 sm:col-span-2 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-3 lg:gap-x-fit-lg-12"
              >
                {serviceColumns.map((side) => (
                  <Column key={side} title={ui.shell.columns[side]}>
                    <ul data-door={side} className="flex flex-col">
                      {services?.[side].map((service) => (
                        <li key={service.slug}>
                          <Link
                            href={servicePath(edition, service.slug)}
                            className={linkClass}
                          >
                            {service.title}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Column>
                ))}
                {company.length > 0 ? (
                  <Column title={ui.shell.columns.company}>
                    <ul className="flex flex-col">
                      {company.map((item) => (
                        <li key={item.id}>
                          <Link
                            href={editionPath(edition, item.path)}
                            className={linkClass}
                          >
                            {ui.shell.nav[item.label]}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </Column>
                ) : null}
              </nav>
            ) : null}

            {hasContact || settings?.socialLinks?.length ? (
              <Column title={ui.shell.columns.contact}>
                <address className="flex flex-col gap-1 not-italic">
                  {email ? (
                    <a
                      href={mailtoHref(email)}
                      className={cn(linkClass, "wrap-anywhere")}
                    >
                      <span className="sr-only">{`${ui.shell.contact.email}: `}</span>
                      {email}
                    </a>
                  ) : null}
                  {phone ? (
                    <a href={telHref(phone)} className={linkClass}>
                      <span className="sr-only">{`${ui.shell.contact.phone}: `}</span>
                      <bdi dir="ltr">{phone}</bdi>
                    </a>
                  ) : null}
                  {whatsapp ? (
                    <a
                      href={whatsappHref(whatsapp)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={linkClass}
                    >
                      {ui.shell.contact.whatsapp}
                      <VisuallyHidden>{` ${ui.opensInNewTab}`}</VisuallyHidden>
                    </a>
                  ) : null}
                  {city ? (
                    <p className="mt-3 text-small text-ink-muted">
                      {city}
                      {locale === "ar" ? "، " : ", "}
                      {ui.shell.country.ye}
                    </p>
                  ) : null}
                </address>
                <SocialLinks
                  links={settings?.socialLinks}
                  newTabLabel={ui.opensInNewTab}
                />
              </Column>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-col gap-8 border-t border-line-subtle pt-8 lg:flex-row lg:flex-wrap lg:items-start lg:justify-between">
          <p className="text-small text-ink-muted">
            ©{" "}
            <bdi dir="ltr">
              {founded && founded < year ? `${founded}–${year}` : year}
            </bdi>
            {brandFull ? ` ${brandFull}` : null}
          </p>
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
          {legal.length > 0 ? (
            <ul className="flex flex-wrap gap-x-6">
              {legal.map((item) => (
                <li key={item.id}>
                  <Link
                    href={editionPath(edition, item.path)}
                    className={linkClass}
                  >
                    {ui.shell.nav[item.label]}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </Container>
    </footer>
  );
}
