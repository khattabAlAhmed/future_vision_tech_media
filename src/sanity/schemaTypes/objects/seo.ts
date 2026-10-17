import { defineField, defineType } from "sanity";

import { bothOrNeither, maxLocaleLength } from "../shared/validation";

// Optional per item SEO. Empty values fall back to the item's own title,
// summary and image, then to the site defaults (see `seoProjection`).
export const seo = defineType({
  name: "seo",
  title: "SEO",
  type: "object",
  options: { collapsible: true, collapsed: true },
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      description: "Leave empty to use the item title.",
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(60)).warning(),
      ],
    }),
    defineField({
      name: "description",
      title: "Description",
      type: "localeText",
      description: "Leave empty to use the item summary.",
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(160)).warning(),
      ],
    }),
    defineField({
      name: "shareImage",
      title: "Share image",
      type: "image",
      description:
        "Shown when the page is shared. Leave empty to use the item image.",
    }),
  ],
});
