import type { Edition, Market } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";
import { whatsappHref } from "@/lib/contact";

import {
  navItems,
  type ContentType,
  type NavGroup,
  type NavItem,
  type NavPlacement,
} from "./items";

// Pure helpers behind the site shell (spec 0009). No reads, no side effects:
// the header and footer pass in what they fetched.

/** The two doors, in reading order: Built, then Seen. */
export const sides = ["built", "seen"] as const;
export type Side = (typeof sides)[number];

/** Which content types have at least one published, visible item. */
export type ContentPresence = Partial<Record<ContentType, boolean>>;

/** The items whose required content exists (spec 0013, AC-5). */
export function available(
  present: ContentPresence,
  items: readonly NavItem[] = navItems,
): NavItem[] {
  return items.filter(
    (item) => item.requires === undefined || present[item.requires] === true,
  );
}

/** The nav items for one placement and group that fit the edition's market. */
export function navFor(
  placement: Exclude<NavPlacement, "both">,
  group: NavGroup,
  market: Market,
  items: readonly NavItem[] = navItems,
): NavItem[] {
  return items.filter(
    (item) =>
      (item.placement === placement || item.placement === "both") &&
      item.group === group &&
      (item.markets === undefined || item.markets.includes(market)) &&
      (placement !== "header" ||
        item.headerMarkets === undefined ||
        item.headerMarkets.includes(market)),
  );
}

/** A door's overview page item, when feature 11 has added it (AC-5). */
export function doorItem(
  side: Side,
  market: Market,
  items: readonly NavItem[] = navItems,
): NavItem | undefined {
  return items.find(
    (item) =>
      item.group === "door" &&
      item.side === side &&
      (item.markets === undefined || item.markets.includes(market)),
  );
}

interface SideItem {
  slug: string | null;
  side: string | null;
  title: string | null;
}

const isSide = (value: string | null): value is Side =>
  value === "built" || value === "seen";

export type Doors<T> = Record<Side, (T & { slug: string; title: string })[]>;

/**
 * Services split into the two doors, keeping their order. An item with no
 * slug, title or side is dropped, so no link is ever empty (AC-6).
 */
export function groupBySide<T extends SideItem>(
  services: readonly T[],
): Doors<T> {
  const doors: Doors<T> = { built: [], seen: [] };
  for (const service of services) {
    const { slug, side, title } = service;
    if (!slug || !isSide(side) || !title?.trim()) continue;
    doors[side].push({ ...service, slug, title });
  }
  return doors;
}

export type CtaTarget =
  { kind: "page"; href: string } | { kind: "whatsapp"; href: string };

/**
 * Where "request a quote" goes (AC-7): the contact page once it is in the
 * nav list, else WhatsApp with the edition's number and a prefilled message,
 * else nowhere (the caller renders no button).
 */
export function ctaTarget({
  items = navItems,
  whatsapp,
  edition,
  market,
  message,
}: {
  items?: readonly NavItem[];
  whatsapp: string | null | undefined;
  edition: Edition;
  market: Market;
  message: string;
}): CtaTarget | null {
  const contact = items.find(
    (item) =>
      item.id === "contact" &&
      (item.markets === undefined || item.markets.includes(market)),
  );
  if (contact)
    return { kind: "page", href: editionPath(edition, contact.path) };
  if (whatsapp?.trim()) {
    return { kind: "whatsapp", href: whatsappHref(whatsapp, message) };
  }
  return null;
}

/**
 * The footer signature split in its two halves (AC-13): at the first
 * ellipsis, or else at the first sentence end (". "), the way the English
 * message is written. The first part keeps its punctuation and takes the
 * Built tint, the second the Seen tint. No break, or nothing after it,
 * returns the whole line.
 */
export function splitHeadline(text: string): [string, string] | [string] {
  const whole = text.trim();
  const match = /…|\.\.\./.exec(whole) ?? /[.!?](?=\s)/.exec(whole);
  if (!match) return [whole];
  const end = match.index + match[0].length;
  const first = whole.slice(0, end).trim();
  const second = whole.slice(end).trim();
  return first && second ? [first, second] : [whole];
}

/** The short name before ` | ` ("Future Vision"), for the compact header (AC-14). */
export function compactBrand(brandShort: string): string {
  const [first = ""] = brandShort.split(" | ");
  return first.trim() || brandShort.trim();
}
