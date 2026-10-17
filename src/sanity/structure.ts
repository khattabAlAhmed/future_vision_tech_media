import type { StructureResolver } from "sanity/structure";

// Studio desk structure: site settings first, then the content lists.
export const structure: StructureResolver = (S) =>
  S.list()
    .id("__root__")
    .title("Content")
    .items([S.listItem().singleton("siteSettings")]);
