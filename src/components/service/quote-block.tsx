import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { FacetDivider } from "@/components/ui/facet-divider";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { mailtoHref, whatsappHref } from "@/lib/contact";
import type { Dictionary } from "@/lib/i18n/dictionary";

export interface QuoteBlockProps {
  /** The service title, named in the prefilled message. */
  title: string;
  side: "built" | "seen";
  /** The edition's number from site settings (the Saudi override on sa). */
  whatsapp: string | null | undefined;
  email: string | null | undefined;
  text: Dictionary["ui"]["service"]["cta"];
}

function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/**
 * "Request a quote" (spec 0008, AC-11): WhatsApp first as the primary
 * action, email second, both with the service named. Never a price. An
 * action whose value is missing is left out; with neither, the block is
 * not rendered.
 */
export function QuoteBlock({
  title,
  side,
  whatsapp,
  email,
  text,
}: QuoteBlockProps) {
  const hasWhatsapp = filled(whatsapp);
  const hasEmail = filled(email);
  if (!hasWhatsapp && !hasEmail) {
    console.error(
      `QuoteBlock: site settings has no WhatsApp number or email, so the quote block for "${title}" is not rendered.`,
    );
    return null;
  }
  const message = text.message(title);

  return (
    <Section door={side} aria-labelledby="service-quote">
      <Container>
        <FacetDivider />
        <div className="grid gap-10 pt-12 md:pt-16 lg:grid-cols-12 lg:gap-x-fit-lg-16 lg:gap-y-16">
          <Heading
            level={2}
            size="display-2"
            id="service-quote"
            className="lg:col-span-7"
          >
            {text.heading}
          </Heading>
          <div className="flex flex-col gap-8 lg:col-span-5 lg:pt-3">
            <Text size="body-lg" tone="muted">
              {text.text}
            </Text>
            <div className="flex flex-wrap gap-4">
              {hasWhatsapp ? (
                <Button
                  href={whatsappHref(whatsapp, message)}
                  external
                  size="lg"
                >
                  {text.whatsapp}
                </Button>
              ) : null}
              {hasEmail ? (
                <Button
                  href={mailtoHref(email, message)}
                  variant="secondary"
                  size="lg"
                >
                  {text.email}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
