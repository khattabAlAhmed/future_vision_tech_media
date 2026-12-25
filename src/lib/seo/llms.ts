import { whatsappHref } from "@/lib/contact";
import type { Dictionary } from "@/lib/i18n/dictionary";
import {
  editionFor,
  locales,
  localeNames,
  type Locale,
} from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { servicePageFor } from "@/lib/services/page-names";

import type { OrganizationFacts } from "./json-ld";
import { fixedRouteLive, type SeoRoute } from "./routes";
import type { SeoRouteItem, SeoRoutesData } from "./sitemap";

/** One service that names a main page, as `llmsServicesQuery` returns it. */
export interface LlmsService {
  slug: string | null;
  side: string | null;
  page: string | null;
  /** Titles of the deliverables. */
  receives: readonly (string | null)[] | null;
  costFactors: readonly (string | null)[] | null;
}

export interface LlmsInput {
  origin: string;
  routes: readonly SeoRoute[];
  /** `organizationQuery` read once per language. */
  facts: Record<Locale, OrganizationFacts>;
  /** `seoRoutesQuery` read once per language. */
  data: Record<Locale, SeoRoutesData>;
  /** `llmsServicesQuery` read once per language. */
  services: Record<Locale, readonly LlmsService[]>;
  dictionaries: Record<Locale, Dictionary>;
}

// The llmstxt.org shape names these sections; `Optional` is a keyword there.
const contactHeading = "Contact";
const optionalHeading = "Optional";

function filled(value: string | null | undefined): value is string {
  return typeof value === "string" && value.trim() !== "";
}

/** A Markdown link whose label can hold any CMS text. */
function link(label: string, url: string, summary?: string | null): string {
  const text = label.replace(/([[\]\\])/g, "\\$1");
  return `- [${text}](${url})${filled(summary) ? `: ${summary.trim()}` : ""}`;
}

/**
 * What the client receives and what affects the cost, under the link of a
 * service that shows a main page (spec 0023, AC-6). Nothing for the others.
 */
function serviceLines(
  input: LlmsInput,
  locale: Locale,
  type: string,
  slug: string,
): string[] {
  const service =
    type === "service"
      ? input.services[locale].find((entry) => entry.slug === slug)
      : undefined;
  if (!service || !servicePageFor(service.page, service.side)) return [];
  const { llms } = input.dictionaries[locale].seo;
  const line = (
    write: (items: readonly string[]) => string,
    values: LlmsService["receives"],
  ) => {
    const items = (values ?? []).filter(filled).map((item) => item.trim());
    return items.length > 0 ? [`  - ${write(items)}`] : [];
  };
  return [
    ...line(llms.receives, service.receives),
    ...line(llms.costFactors, service.costFactors),
  ];
}

/** Both languages in one label, Arabic first, for the shared sections. */
function both(
  dictionaries: LlmsInput["dictionaries"],
  pick: (dictionary: Dictionary) => string,
): string {
  return `${pick(dictionaries.ar)} / ${pick(dictionaries.en)}`;
}

/** Work shows on both markets; anything else only on its own market. */
function isSaudiOnly(item: SeoRouteItem, type: string): boolean {
  return type !== "work" && item.market === "sa";
}

function factsParagraph(
  facts: OrganizationFacts,
  dictionary: Dictionary,
): string {
  const { llms } = dictionary.seo;
  const sentences: string[] = [];
  const city = facts.address?.locality;
  if (filled(facts.brandShort) && facts.foundedYear != null && filled(city)) {
    sentences.push(
      llms.founded({ name: facts.brandShort, year: facts.foundedYear, city }),
    );
  }
  sentences.push(llms.serves([dictionary.market.ye, dictionary.market.sa]));
  const stats = facts.stats;
  if (
    stats?.projects != null &&
    stats.yearsExperience != null &&
    stats.clients != null
  ) {
    sentences.push(
      llms.numbers({
        projects: stats.projects,
        years: stats.yearsExperience,
        clients: stats.clients,
      }),
    );
  }
  return sentences.join(" ");
}

/** One language's section: its Yemen edition's fixed pages, then each content section. */
function languageSection(input: LlmsInput, locale: Locale): string[] {
  const { origin, routes, data, dictionaries } = input;
  const dictionary = dictionaries[locale];
  const edition = editionFor(locale, "ye");
  const url = (path: string) => `${origin}${editionPath(edition, path)}`;

  const fixed = routes.flatMap((route) =>
    route.kind === "fixed" &&
    (route.markets ?? ["ye"]).includes("ye") &&
    fixedRouteLive(route, data[locale])
      ? [link(dictionary.seo.llms.pages[route.llmsLabel], url(route.path))]
      : [],
  );
  const sections = routes.flatMap((route) => {
    if (route.kind !== "content") return [];
    const items = (data[locale].items?.[route.type] ?? []).flatMap((item) =>
      item.slug && filled(item.title) && !isSaudiOnly(item, route.type)
        ? [
            link(item.title, url(route.path(item.slug)), item.summary),
            ...serviceLines(input, locale, route.type, item.slug),
          ]
        : [],
    );
    if (items.length === 0) return [];
    return [
      "",
      `### ${dictionary.seo.llms.sections[route.llmsSection]}`,
      "",
      ...items,
    ];
  });
  return [`## ${localeNames[locale]}`, "", ...fixed, ...sections];
}

/** The Saudi homes and every item that exists only on the Saudi market. */
function saudiSection(input: LlmsInput): string[] {
  const { origin, routes, data, dictionaries } = input;
  const homes = locales.map((locale) => {
    const { llms } = dictionaries[locale].seo;
    return link(
      `${llms.pages.home} · ${llms.saudiVersion}`,
      `${origin}${editionPath(editionFor(locale, "sa"))}`,
    );
  });
  const items = routes.flatMap((route) => {
    if (route.kind !== "content") return [];
    return locales.flatMap((locale) => {
      const edition = editionFor(locale, "sa");
      return (data[locale].items?.[route.type] ?? []).flatMap((item) =>
        item.slug && filled(item.title) && isSaudiOnly(item, route.type)
          ? [
              link(
                item.title,
                `${origin}${editionPath(edition, route.path(item.slug))}`,
                item.summary,
              ),
              ...serviceLines(input, locale, route.type, item.slug),
            ]
          : [],
      );
    });
  });
  return [`## ${dictionaries.en.market.sa}`, "", ...homes, ...items];
}

function contactSection(input: LlmsInput): string[] {
  const { dictionaries } = input;
  const facts = input.facts.en;
  const saudi = both(dictionaries, (dictionary) => dictionary.market.sa);
  const lines = [
    filled(facts.email)
      ? link(
          both(dictionaries, (d) => d.seo.llms.email),
          `mailto:${facts.email}`,
        )
      : null,
    filled(facts.whatsapp)
      ? link(
          both(dictionaries, (d) => d.seo.llms.whatsapp),
          whatsappHref(facts.whatsapp),
        )
      : null,
    filled(facts.phone)
      ? link(
          both(dictionaries, (d) => d.seo.llms.phone),
          `tel:${facts.phone}`,
        )
      : null,
    filled(facts.saWhatsapp)
      ? link(
          `${both(dictionaries, (d) => d.seo.llms.whatsapp)} · ${saudi}`,
          whatsappHref(facts.saWhatsapp),
        )
      : null,
    filled(facts.saPhone)
      ? link(
          `${both(dictionaries, (d) => d.seo.llms.phone)} · ${saudi}`,
          `tel:${facts.saPhone}`,
        )
      : null,
  ].filter((line) => line !== null);
  return [`## ${contactHeading}`, "", ...lines];
}

/**
 * llms.txt (spec 0006, AC-11), pure: one bilingual Markdown file in the
 * llmstxt.org shape, built only from managed content and the dictionaries.
 * Every link is absolute. No price ever appears, and every number is the
 * shared `stats` value.
 */
export function buildLlmsTxt(input: LlmsInput): string {
  const { facts, dictionaries, origin } = input;
  const title = locales
    .map((locale) => facts[locale].brandShort)
    .filter(filled)
    .join(" / ");
  const quote = locales
    .map((locale) => facts[locale].description)
    .filter(filled)
    .map((text) => `> ${text.trim()}`)
    .join("\n>\n");

  const blocks = [
    [`# ${title}`],
    quote ? [quote] : [],
    ...locales.map((locale) => [
      factsParagraph(facts[locale], dictionaries[locale]),
    ]),
    languageSection(input, "ar"),
    languageSection(input, "en"),
    saudiSection(input),
    contactSection(input),
    [
      `## ${optionalHeading}`,
      "",
      link(
        both(dictionaries, (d) => d.seo.llms.sitemap),
        `${origin}/sitemap.xml`,
      ),
    ],
  ];
  const text = blocks
    .filter((block) => block.length > 0)
    .map((block) => block.join("\n"))
    .join("\n\n");
  return `${text}\n`;
}
