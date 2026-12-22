import { ArtTrigger } from "@/components/brand/art/art-trigger";
import { EmptyPlate } from "@/components/brand/states/empty-plate";
import { QuoteBlock } from "@/components/service/quote-block";
import { Container } from "@/components/ui/container";
import { Eyebrow, Heading } from "@/components/ui/heading";
import { Section } from "@/components/ui/section";
import { Text } from "@/components/ui/text";
import { dictionaryFor } from "@/lib/i18n/dictionary";
import type { Edition, Locale } from "@/lib/i18n/editions";
import { cn } from "@/lib/cn";

import { WorkCard, type WorkItem } from "./work-card";
import { WorkFilter } from "./work-filter";
import { filterOptions } from "./work-filter-logic";

const listId = "work-list";

/**
 * The work listing body (spec 0013, AC-1, AC-2), pure: every case study in
 * the HTML, the first across the row at 16/9 and the rest two per row, with
 * the filter island on top. Without JavaScript the filter is hidden and the
 * whole list is the page.
 */
export function WorkListing({
  items,
  contact,
  edition,
  locale,
}: {
  items: readonly WorkItem[];
  contact: { whatsapp?: string | null; email?: string | null };
  edition: Edition;
  locale: Locale;
}) {
  const { ui } = dictionaryFor(locale);
  const text = ui.work;
  const { sides, sectors } = filterOptions(items, ui.side);
  const hasFilter = sides.length > 1 || sectors.length > 1;

  return (
    <>
      <Section className="pt-16 md:pt-28">
        <Container className="flex flex-col gap-10">
          <div className="flex max-w-4xl flex-col gap-6">
            <Eyebrow>{text.filter.count(items.length)}</Eyebrow>
            <Heading level={1} size="display-1" className="latin:leading-[0.9]">
              {text.title}
            </Heading>
            <Text
              size="body-lg"
              tone="muted"
              className="max-w-(--container-prose)"
            >
              {text.intro}
            </Text>
          </div>
          {hasFilter ? (
            <>
              <noscript>
                <style>{"[data-work-filter]{display:none}"}</style>
              </noscript>
              <WorkFilter
                listId={listId}
                items={items.map((item) => ({
                  slug: item.slug,
                  sides: item.sides,
                  sectors: item.sectors.map((sector) => sector.slug),
                }))}
                sides={sides}
                sectors={sectors}
                text={{
                  label: text.filter.label,
                  all: text.filter.all,
                  sideLabel: text.filter.sideLabel,
                  sectorLabel: text.filter.sectorLabel,
                  counts: Array.from({ length: items.length + 1 }, (_, count) =>
                    text.filter.count(count),
                  ),
                  showAll: text.filter.showAll,
                }}
              />
            </>
          ) : null}
        </Container>
      </Section>

      <Section className="pt-0">
        <Container>
          <ol
            id={listId}
            className="grid gap-x-10 gap-y-16 md:grid-cols-2 lg:gap-x-16 lg:gap-y-24"
          >
            {items.map((item, index) => (
              <li
                key={item.slug}
                data-work-item={item.slug}
                data-sides={item.sides.join(" ")}
                data-sectors={item.sectors
                  .map((sector) => sector.slug)
                  .join(" ")}
                className={cn(index === 0 && "md:col-span-2")}
              >
                <WorkCard
                  item={item}
                  edition={edition}
                  locale={locale}
                  featured={index === 0}
                  eager={index === 0}
                />
              </li>
            ))}
          </ol>
          <div data-work-empty="" hidden className="py-12">
            <ArtTrigger>
              <EmptyPlate />
            </ArtTrigger>
            <p className="mt-6 text-body-lg text-ink-muted">
              {text.filter.empty}
            </p>
          </div>
        </Container>
      </Section>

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
