import { defineType } from "sanity";

import { localeFields } from "../shared/languages";

// Short text in both languages. Each use sets its own rule:
// `requireLocales` (both) or `bothOrNeither` (optional).
export const localeString = defineType({
  name: "localeString",
  title: "Text (both languages)",
  type: "object",
  fields: localeFields("string"),
});
