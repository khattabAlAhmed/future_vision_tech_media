import { WhatsappLogoIcon } from "@phosphor-icons/react/ssr";

import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { BrandIcon } from "@/components/brand/icons/brand-icon";
import {
  FailedIcon,
  SendingIcon,
  SentIcon,
} from "@/components/brand/icons/state-icon";
import {
  CountryMapSection,
  type MapContent,
} from "@/components/maps/country-map";
import { Container } from "@/components/ui/container";
import { FacetLayer } from "@/components/ui/facet-layer";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { mailtoHref, whatsappHref } from "@/lib/contact";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import { editions, type Edition, type Locale } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { countryForMarket } from "@/lib/maps";

import { ContactForm } from "./contact-form";

const filled = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim() !== "";

/**
 * The contact page body (spec 0016): a type led hero, the direct channels
 * as two large faceted cards (each only when set), the form, then the map
 * of the edition's country (spec 0020.3).
 */
export function ContactBody({
  edition,
  locale,
  contact,
  map,
}: {
  edition: Edition;
  locale: Locale;
  contact: { whatsapp?: string | null; email?: string | null };
  map: MapContent | null;
}) {
  const { ui, art } = dictionaryFor(locale);
  const text = ui.contact;
  const whatsapp = filled(contact.whatsapp)
    ? whatsappHref(contact.whatsapp, text.whatsappMessage)
    : null;
  const email = filled(contact.email) ? mailtoHref(contact.email) : null;
  const channels = [
    whatsapp
      ? {
          key: "whatsapp",
          href: whatsapp,
          external: true,
          // WhatsApp keeps its own mark (a trademark), never redrawn.
          icon: (
            <WhatsappLogoIcon
              size={40}
              aria-hidden="true"
              className="shrink-0 text-highlight"
            />
          ),
          label: text.whatsapp,
          hint: text.whatsappHint,
          value: contact.whatsapp,
        }
      : null,
    email
      ? {
          key: "email",
          href: email,
          external: false,
          icon: <BrandIcon name="email" className="size-10 text-highlight" />,
          label: text.email,
          hint: text.emailHint,
          value: contact.email,
        }
      : null,
  ].filter((channel) => channel !== null);

  return (
    <>
      <Section className="pt-16 md:pt-28">
        <Container className="flex flex-col gap-6">
          <Eyebrow>{text.eyebrow}</Eyebrow>
          <Heading level={1} size="display-1" className="latin:leading-[0.9]">
            {text.title}
          </Heading>
          <p className="max-w-[46rem] font-display text-heading-2 text-ink-muted">
            {text.intro}
          </p>
        </Container>
      </Section>

      <Section className="pt-0">
        <Container className="@container/split">
          <div className="grid gap-16 border-t border-line-subtle pt-10 split:grid-cols-12">
            {channels.length > 0 ? (
              <div
                aria-labelledby="contact-channels"
                role="group"
                className="flex min-w-0 flex-col gap-6 split:sticky split:top-28 split:col-span-5 split:self-start"
              >
                <h2
                  id="contact-channels"
                  className="text-caption tracking-wide text-ink-muted uppercase"
                >
                  {text.channels}
                </h2>
                <ul className="flex flex-col gap-4">
                  {channels.map((channel) => (
                    <li key={channel.key} className="@container">
                      <a
                        href={channel.href}
                        {...(channel.external
                          ? { target: "_blank", rel: "noopener noreferrer" }
                          : {})}
                        data-door={
                          channel.key === "whatsapp" ? "seen" : "built"
                        }
                        className="facet group relative isolate flex items-center gap-4 p-5 text-ink transition-colors duration-150 [--facet-border:var(--line)] hover:[--facet-border:var(--ink)] hover:[--facet-fill:var(--surface-raised)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:outline-solid md:p-8 @max-[14rem]:flex-col @max-[14rem]:items-start"
                      >
                        <FacetLayer />
                        {channel.icon}
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <span className="font-display text-heading-3 wrap-anywhere">
                            {channel.label}
                          </span>
                          <bdi
                            dir="ltr"
                            className="text-start text-body wrap-anywhere text-ink"
                          >
                            {channel.value}
                          </bdi>
                          <span className="text-small text-ink-muted">
                            {channel.hint}
                          </span>
                        </span>
                        <BrandIcon
                          name="arrow-out"
                          className="shrink-0 text-ink-muted transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 max-sm:hidden rtl:group-hover:-translate-x-0.5"
                        />
                        {channel.external ? (
                          <VisuallyHidden>{ui.opensInNewTab}</VisuallyHidden>
                        ) : null}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div
              className={
                channels.length > 0
                  ? "flex min-w-0 flex-col gap-8 split:col-span-7"
                  : "flex min-w-0 flex-col gap-8 split:col-span-8"
              }
            >
              <h2
                id="contact-form"
                className="font-display text-heading-1 text-ink"
              >
                {channels.length > 0 ? text.form : text.eyebrow}
              </h2>
              <ContactForm
                edition={edition}
                text={text}
                channels={{ whatsapp, email }}
                resetHref={editionPath(edition, "/contact")}
                art={{
                  sending: (
                    <ArtTrigger>
                      <SendingIcon />
                    </ArtTrigger>
                  ),
                  sent: (
                    <ArtTrigger>
                      <SentIcon label={art.states.sent} />
                    </ArtTrigger>
                  ),
                  failed: (
                    <ArtTrigger className="shrink-0">
                      <FailedIcon />
                    </ArtTrigger>
                  ),
                }}
              />
            </div>
          </div>
        </Container>
      </Section>

      <CountryMapSection
        country={countryForMarket(editions[edition].market)}
        content={map}
        locale={locale}
      />
    </>
  );
}
