import { defineType } from "sanity";

import { localeFields } from "../shared/languages";

// Rich text in both languages. Each use sets its own rule.
export const localeBlockContent = defineType({
  name: "localeBlockContent",
  title: "Rich text (both languages)",
  type: "object",
  fields: localeFields("blockContent"),
});
