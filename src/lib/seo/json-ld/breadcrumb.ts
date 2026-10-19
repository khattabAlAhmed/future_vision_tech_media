import type { BreadcrumbList } from "schema-dts";

import type { Dictionary } from "@/lib/i18n/dictionary";
import type { Edition } from "@/lib/i18n/editions";
import { editionPath } from "@/lib/i18n/paths";

export interface Crumb {
  name: string;
  /** After the edition, for example `/services`. */
  path: string;
}

/**
 * The trail to an inner page, in the same edition, starting at the edition
 * home (spec 0006, AC-9). No visible trail is required.
 */
export function breadcrumbNode(
  trail: readonly Crumb[],
  edition: Edition,
  origin: string,
  dictionary: Dictionary,
): BreadcrumbList {
  const items = [{ name: dictionary.seo.home, path: "" }, ...trail];
  return {
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: `${origin}${editionPath(edition, item.path)}`,
    })),
  };
}
