import { defineType } from "sanity";

import { localeFields } from "../shared/languages";

// Longer plain text in both languages. Each use sets its own rule and,
// where it needs one, a length limit through `maxLocaleLength`.
export const localeText = defineType({
  name: "localeText",
  title: "Long text (both languages)",
  type: "object",
  fields: localeFields("text"),
});
