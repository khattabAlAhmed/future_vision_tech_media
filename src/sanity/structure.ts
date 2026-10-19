import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import type { StructureResolver } from "sanity/structure";

// Listable types, each a drag and drop list in this order.
const orderedTypes = [
  { type: "service", title: "Services" },
  { type: "sector", title: "Sectors" },
  { type: "work", title: "Work" },
  { type: "testimonial", title: "Testimonials" },
  { type: "teamMember", title: "Team" },
  { type: "faq", title: "FAQ" },
];

// Studio desk structure: site settings first, then the content lists, then
// redirects (spec 0006, AC-12).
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
      S.listItem()
        .title("Clients")
        .schemaType("client")
        .child(
          S.documentTypeList("client")
            .title("Clients")
            .defaultOrdering([{ field: "name.en", direction: "asc" }]),
        ),
      S.divider(),
      S.listItem()
        .title("Redirects")
        .schemaType("redirect")
        .child(
          S.documentTypeList("redirect")
            .title("Redirects")
            .defaultOrdering([{ field: "from", direction: "asc" }]),
        ),
    ]);
