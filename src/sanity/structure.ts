import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import type { StructureResolver } from "sanity/structure";

// Listable types, each a drag and drop list in this order.
const orderedTypes = [
  { type: "service", title: "Services" },
  { type: "sector", title: "Sectors" },
];

// Studio desk structure: site settings first, then the content lists.
export const structure: StructureResolver = (S, context) =>
  S.list()
    .id("__root__")
    .title("Content")
    .items([
      S.listItem().singleton("siteSettings"),
      S.divider(),
      ...orderedTypes.map(({ type, title }) =>
        orderableDocumentListDeskItem({ type, title, S, context }),
      ),
    ]);
