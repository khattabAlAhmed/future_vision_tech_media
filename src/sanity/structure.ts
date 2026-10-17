import type { StructureResolver } from "sanity/structure";

// Studio desk structure. Singletons and grouped lists arrive with the content model (feature 3).
export const structure: StructureResolver = (S) =>
  S.list().title("Content").items(S.documentTypeListItems());
