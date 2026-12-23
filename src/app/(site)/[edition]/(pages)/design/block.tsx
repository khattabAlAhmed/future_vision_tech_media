import type { ReactNode } from "react";

import { Container } from "@/components/ui/container";
import { Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";

/** One titled band of the preview page, on dark or on light. */
export function Block({
  id,
  title,
  tone,
  door,
  children,
}: {
  id: string;
  title: string;
  tone?: "light";
  door?: "built" | "seen";
  children: ReactNode;
}) {
  return (
    <Section
      id={id}
      tone={tone}
      door={door}
      aria-labelledby={`${id}-title`}
      className="border-t border-line-subtle"
    >
      <Container className="flex flex-col gap-12">
        <Heading level={2} size="heading-1" id={`${id}-title`}>
          {title}
        </Heading>
        {children}
      </Container>
    </Section>
  );
}
