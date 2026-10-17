import { defineField, defineType } from "sanity";

import { commonFields, listPreview, slugField } from "../shared/fields";
import { requireLocales } from "../shared/validation";

// A sector the studio serves (for example health, government, retail).
export const sector = defineType({
  name: "sector",
  title: "Sector",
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
      name: "summary",
      title: "Summary",
      type: "localeText",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({ name: "image", title: "Image", type: "accessibleImage" }),
    defineField({ name: "seo", title: "SEO", type: "seo" }),
    ...commonFields("sector"),
  ],
  preview: listPreview(),
});
