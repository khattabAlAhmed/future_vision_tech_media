import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Text } from "@/components/ui/text";
import { whatsappHref } from "@/lib/contact";
import type { Side } from "@/lib/nav/nav";

/**
 * A door page's closing (spec 0019.1, AC-D5, AC-D10): the heading, a line
 * that asks for a quote (never a price), the accent quote button to the
 * contact page and, when the edition has a number, a WhatsApp link.
 */
export function WorldClosing({
  side,
  id,
  heading,
  text,
  quote,
  quoteHref,
  whatsapp,
  whatsappLabel,
  whatsappMessage,
  tone,
  className,
  after,
}: {
  side: Side;
  id: string;
  heading: string;
  text: string;
  quote: string;
  quoteHref: string;
  whatsapp: string | null | undefined;
  whatsappLabel: string;
  whatsappMessage: string;
  tone?: "dark";
  className?: string;
  after?: ReactNode;
}) {
  const number = whatsapp?.trim();
  return (
    <section
      aria-labelledby={id}
      data-door={side}
      data-tone={tone}
      className={`bg-surface py-section text-ink ${className ?? ""}`}
    >
      <Container className="flex flex-col gap-12">
        <div className="grid gap-8 lg:grid-cols-12 lg:items-end lg:gap-x-fit-lg-8">
          <Heading level={2} size="display-2" id={id} className="lg:col-span-7">
            {heading}
          </Heading>
          <div className="flex flex-col gap-6 lg:col-span-5">
            <Text size="body-lg" tone="muted">
              {text}
            </Text>
            <div className="flex flex-wrap gap-4">
              <Button href={quoteHref} size="lg">
                {quote}
              </Button>
              {number ? (
                <Button
                  href={whatsappHref(number, whatsappMessage)}
                  variant="secondary"
                  size="lg"
                  external
                >
                  {whatsappLabel}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
        {after}
      </Container>
    </section>
  );
}
