import { defineArrayMember, defineField, defineType } from "sanity";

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

const firstYear = 2018;

// A case study. Whether it is tech, media or both is derived from its linked
// services when read (see `sidesProjection`), never stored here.
export const work = defineType({
  name: "work",
  title: "Work",
  type: "document",
  groups: [
    { name: "main", title: "Main", default: true },
    { name: "story", title: "Story" },
    { name: "media", title: "Media" },
    { name: "links", title: "Links" },
    { name: "seo", title: "SEO" },
  ],
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      group: "main",
      validation: (rule) => rule.custom(requireLocales),
    }),
    { ...slugField(), group: "main" },
    defineField({
      name: "year",
      title: "Year",
      type: "number",
      group: "main",
      // The upper bound is computed each time validation runs.
      validation: (rule) =>
        rule
          .required()
          .integer()
          .min(firstYear)
          .custom((value) => {
            const latest = new Date().getFullYear() + 1;
            return typeof value !== "number" || value <= latest
              ? true
              : `Use a year from ${firstYear} to ${latest}.`;
          }),
    }),
    defineField({
      name: "summary",
      title: "Summary",
      type: "localeText",
      group: "main",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(240)),
      ],
    }),
    defineField({
      name: "challenge",
      title: "Challenge",
      type: "localeBlockContent",
      group: "story",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "approach",
      title: "What we did",
      type: "localeBlockContent",
      group: "story",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "result",
      title: "Result",
      type: "localeBlockContent",
      group: "story",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "metrics",
      title: "Result metrics",
      type: "array",
      group: "story",
      of: [defineArrayMember({ type: "metric" })],
      validation: (rule) => rule.required().min(1).max(6),
    }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "accessibleImage",
      group: "media",
      validation: (rule) => [
        rule.custom(requireImage),
        rule.custom(minWidthWarning(1600)).warning(),
      ],
    }),
    defineField({
      name: "heroVideo",
      title: "Hero video",
      type: "youtubeVideo",
      group: "media",
    }),
    defineField({
      name: "gallery",
      title: "Gallery",
      type: "array",
      group: "media",
      of: [
        defineArrayMember({
          type: "accessibleImage",
          validation: (rule) => rule.custom(minWidthWarning(1600)).warning(),
        }),
        defineArrayMember({ type: "youtubeVideo" }),
      ],
      validation: (rule) => rule.max(20),
    }),
    defineField({
      name: "client",
      title: "Client",
      type: "reference",
      group: "links",
      to: [{ type: "client" }],
    }),
    defineField({
      name: "services",
      title: "Services",
      type: "array",
      group: "links",
      description: "Decides whether this shows as tech, media or both.",
      of: [defineArrayMember({ type: "reference", to: [{ type: "service" }] })],
      validation: (rule) => rule.required().min(1).unique(),
    }),
    defineField({
      name: "sectors",
      title: "Sectors",
      type: "array",
      group: "links",
      of: [defineArrayMember({ type: "reference", to: [{ type: "sector" }] })],
      validation: (rule) => rule.unique(),
    }),
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
    { ...showOnHomeField(), group: "main" },
    ...commonFields("work").map((field) => ({ ...field, group: "main" })),
  ],
  preview: listPreview(),
});
