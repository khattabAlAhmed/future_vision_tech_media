import { defineField, defineType } from "sanity";

import {
  commonFields,
  listPreview,
  showOnHomeField,
  slugField,
} from "../shared/fields";
import {
  maxLocaleLength,
  minWidthWarning,
  requireImage,
  requireLocales,
} from "../shared/validation";

// One service under Built (tech) or Seen (media). Work and FAQ point here.
export const service = defineType({
  name: "service",
  title: "Service",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    slugField(),
    defineField({
      name: "side",
      title: "Side",
      type: "string",
      options: {
        list: [
          { title: "Built (tech)", value: "built" },
          { title: "Seen (media)", value: "seen" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "summary",
      title: "Summary",
      type: "localeText",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(200)),
      ],
    }),
    defineField({
      name: "body",
      title: "Body",
      type: "localeBlockContent",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "accessibleImage",
      validation: (rule) => [
        rule.custom(requireImage),
        rule.custom(minWidthWarning(1600)).warning(),
      ],
    }),
    defineField({ name: "seo", title: "SEO", type: "seo" }),
    showOnHomeField(),
    ...commonFields("service"),
  ],
  preview: listPreview(),
});
