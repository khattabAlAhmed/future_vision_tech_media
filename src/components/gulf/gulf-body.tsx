import {
  BankIcon,
  CalendarCheckIcon,
  ChatCircleTextIcon,
  FileTextIcon,
  GlobeHemisphereEastIcon,
} from "@phosphor-icons/react/ssr";
import type { Icon as PhosphorIcon } from "@phosphor-icons/react";

import { QuoteBlock } from "@/components/service/quote-block";
import { Container } from "@/components/ui/container";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Locale } from "@/lib/i18n/editions";
import type { GulfPageQueryResult } from "@/sanity/types";

import type { readDraftGulf } from "./gulf-data";

/** The Gulf clients page data, published or the editor's draft (stega encoded). */
export type GulfData =
  GulfPageQueryResult | Awaited<ReturnType<typeof readDraftGulf>>;

type Contact = { whatsapp?: string | null; email?: string | null };

const filled = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim() !== "";

const topicIcons: Record<string, PhosphorIcon> = {
  contract: FileTextIcon,
  payment: BankIcon,
  meetings: CalendarCheckIcon,
  replyTime: ChatCircleTextIcon,
  remote: GlobeHemisphereEastIcon,
};

/** The topics with both a title and a text, in dashboard order. */
export function completeTopics(data: GulfData | null | undefined) {
  return (data?.topics ?? []).filter(
    (item) => filled(item.title) && filled(item.text),
  );
}

/**
 * The Working with Gulf clients page body (spec 0018), pure: a type led
 * hero, the topics as a ruled list with an icon each (no scroll reveal: they
 * start near the fold), then the quote block.
 */
export function GulfBody({
  data,
  contact,
  locale,
}: {
  data: GulfData;
  contact: Contact;
  locale: Locale;
}) {
  const { ui } = dictionaryFor(locale);
  const text = ui.gulf;
  const topics = completeTopics(data);

  return (
    <>
      <Section className="pt-16 md:pt-28">
        <Container className="flex flex-col gap-6">
          <Eyebrow>{text.eyebrow}</Eyebrow>
          <Heading
            level={1}
            size="display-1"
            className="max-w-[18ch] latin:leading-[0.9]"
          >
            {text.title}
          </Heading>
          {filled(data?.intro) ? (
            <p className="max-w-[52rem] font-display text-heading-2 text-ink-muted">
              {data.intro}
            </p>
          ) : null}
        </Container>
      </Section>

      {topics.length > 0 ? (
        <Section door="built" aria-labelledby="gulf-topics" className="pt-0">
          <Container>
            <h2
              id="gulf-topics"
              className="border-t border-line-subtle pt-10 text-caption tracking-wide text-ink-muted uppercase"
            >
              {text.topics}
            </h2>
            <ul className="mt-6">
              {topics.map((item) => {
                const TopicIcon = topicIcons[item.topic ?? ""] ?? FileTextIcon;
                return (
                  <li
                    key={item._key}
                    className="grid gap-4 border-b border-line-subtle py-10 md:grid-cols-12 md:gap-8"
                  >
                    <TopicIcon
                      size={48}
                      weight="light"
                      aria-hidden="true"
                      className="text-highlight md:col-span-1"
                    />
                    <h3 className="font-display text-heading-2 text-ink md:col-span-5">
                      {item.title}
                    </h3>
                    <Text size="body-lg" tone="muted" className="md:col-span-6">
                      {item.text}
                    </Text>
                  </li>
                );
              })}
            </ul>
          </Container>
        </Section>
      ) : null}

      <QuoteBlock
        title={text.title}
        side="built"
        whatsapp={contact.whatsapp}
        email={contact.email}
        text={{ ...ui.service.cta, message: () => text.quoteMessage }}
      />
    </>
  );
}
