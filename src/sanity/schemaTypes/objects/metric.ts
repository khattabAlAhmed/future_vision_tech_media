import { defineField, defineType } from "sanity";

import { requireLocales } from "../shared/validation";

// A case study result. The value is one string for both languages,
// so the number can never differ between them.
export const metric = defineType({
  name: "metric",
  title: "Result metric",
  type: "object",
  fields: [
    defineField({
      name: "value",
      title: "Value",
      type: "string",
      description: "For example +40% or 3x. Shared by both languages.",
      validation: (rule) => rule.required().max(12),
    }),
    defineField({
      name: "label",
      title: "Label",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
  ],
  preview: {
    select: { title: "value", subtitle: "label.en" },
  },
});
