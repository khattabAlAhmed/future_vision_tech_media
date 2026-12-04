import type { ItemList } from "schema-dts";

import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

export interface ListEntry {
  name: string;
  /** After the edition, for example `/services/web-development`. */
  path: string;
}

/**
 * An ordered list of links on a listing page (feature 11): the entries in
 * the order the page shows them, each pointing to its own page, where the
 * full node lives. Never an offer or a price.
 */
export function itemListNode(
  name: string,
  entries: readonly ListEntry[],
  edition: Edition,
  origin: string,
): ItemList {
  return {
    "@type": "ItemList",
    name,
    numberOfItems: entries.length,
    itemListElement: entries.map((entry, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: entry.name,
      url: `${origin}${editionPath(edition, entry.path)}`,
    })),
  };
}
