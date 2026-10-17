import { defineField, defineType } from "sanity";

import { commonFields, showOnHomeField } from "../shared/fields";
import {
  bothOrNeither,
  maxLocaleLength,
  requireLocales,
} from "../shared/validation";

// A client's words. The quote is stored in both languages; the original
// language lets the site mark the other one as a translation.
export const testimonial = defineType({
  name: "testimonial",
  title: "Testimonial",
  type: "document",
  fields: [
    defineField({
      name: "quote",
      title: "Quote",
      type: "localeText",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(600)),
      ],
    }),
    defineField({
      name: "originalLanguage",
      title: "Originally said in",
      type: "string",
      options: {
        list: [
          { title: "Arabic", value: "ar" },
          { title: "English", value: "en" },
        ],
        layout: "radio",
        direction: "horizontal",
      },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "personName",
      title: "Person name",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "personRole",
      title: "Person role",
      type: "localeString",
      validation: (rule) => rule.custom(bothOrNeither),
    }),
    defineField({ name: "photo", title: "Photo", type: "accessibleImage" }),
    defineField({ name: "video", title: "Video", type: "youtubeVideo" }),
    defineField({
      name: "client",
      title: "Client",
      type: "reference",
      to: [{ type: "client" }],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "work",
      title: "Case study",
      type: "reference",
      to: [{ type: "work" }],
    }),
    showOnHomeField(),
    ...commonFields("testimonial"),
  ],
  preview: {
    select: {
      ar: "personName.ar",
      en: "personName.en",
      quote: "quote.en",
      market: "market",
      visible: "visible",
    },
    prepare: ({ ar, en, quote, market, visible }) => ({
      title: ar || en || "Untitled",
      subtitle: [quote, market, visible ? null : "hidden"]
        .filter(Boolean)
        .join(" · "),
    }),
  },
});
