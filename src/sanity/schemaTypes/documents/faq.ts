import { defineArrayMember, defineField, defineType } from "sanity";

import { commonFields, listPreview } from "../shared/fields";
import { requireLocales } from "../shared/validation";

// One question and answer, optionally linked to the services it is about.
export const faq = defineType({
  name: "faq",
  title: "FAQ",
  type: "document",
  fields: [
    defineField({
      name: "question",
      title: "Question",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "answer",
      title: "Answer",
      type: "localeBlockContent",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "services",
      title: "Services",
      type: "array",
      description: "Shows this question on these service pages too.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "service" }] })],
      validation: (rule) => rule.unique(),
    }),
    ...commonFields("faq"),
  ],
  preview: listPreview("question"),
});
