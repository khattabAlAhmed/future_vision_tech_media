import type { WorldServicePage } from "@/components/worlds/service-parts";
import type { WorldContact } from "@/components/worlds/types";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

// Which answers a main page has, in order, and the ground under each (spec
// 0023). Pure, so an empty service can be tested without markup.

export const answerNames = [
  "compare",
  "receive",
  "cost",
  "steps",
  "work",
  "faq",
  "quote",
  "others",
] as const;
export type AnswerName = (typeof answerNames)[number];

const filled = (value: string | null | undefined): string | null =>
  value?.trim() || null;

/** The two ways to ask for a quote, each null when site settings lacks it. */
export const contactWays = ({ whatsapp, email }: WorldContact) => ({
  whatsapp: filled(whatsapp),
  email: filled(email),
});

const hasQuote = (contact: WorldContact) =>
  Object.values(contactWays(contact)).some(Boolean);

/**
 * Where a quote button leads: down to the quote section, or to the contact
 * page when that section is not shown, so it never points at nothing.
 */
export const quoteHref = (contact: WorldContact, edition: Edition): string =>
  hasQuote(contact) ? "#quote" : editionPath(edition, "/contact");

/** The answers that have something to say, in the page's order. */
export function answersOf(
  service: WorldServicePage,
  contact: WorldContact,
): AnswerName[] {
  const has: Record<AnswerName, boolean> = {
    compare: Boolean(service.comparison?.rows.length),
    receive: service.deliverables.length > 0,
    cost: service.costFactors.length > 0 || service.needs.length > 0,
    steps: service.process.length > 0,
    work: service.relatedWork.length > 0,
    faq: service.faq.length > 0,
    quote: hasQuote(contact),
    others: service.doorServices.some(({ slug }) => slug !== service.slug),
  };
  return answerNames.filter((name) => has[name]);
}

/** The page's own ground, the raised one, or a full colour. */
export type SectionGround = "base" | "raised" | "teal" | "amber" | "coral";

const ownGround: Readonly<Record<AnswerName, SectionGround>> = {
  compare: "base",
  receive: "teal",
  cost: "base",
  steps: "raised",
  work: "base",
  faq: "base",
  quote: "amber",
  others: "base",
};

const groundOf = (name: string): SectionGround | undefined =>
  (ownGround as Readonly<Record<string, SectionGround>>)[name];

/**
 * Each answer with its ground. A section whose own ground is the one just
 * before it, because the section between them is missing, takes the other. A
 * page may have sections of its own among them; they stand on the page's.
 */
export const groundsFor = <Name extends string = AnswerName>(
  names: readonly Name[],
  before: SectionGround,
  wanted: Partial<Record<NoInfer<Name>, SectionGround>> = {},
): { name: Name; ground: SectionGround }[] =>
  names.reduce<{ name: Name; ground: SectionGround }[]>((done, name) => {
    const own = wanted[name] ?? groundOf(name) ?? "base";
    const other = own === "base" ? "raised" : "base";
    const last = done.at(-1)?.ground ?? before;
    return [...done, { name, ground: own === last ? other : own }];
  }, []);
