import { defineField, defineType } from "sanity";

import { requireLocales } from "../shared/validation";

// Yemen and Saudi first, then the rest of the Gulf.
const countries = [
  { title: "Yemen", value: "YE" },
  { title: "Saudi Arabia", value: "SA" },
  { title: "United Arab Emirates", value: "AE" },
  { title: "Oman", value: "OM" },
  { title: "Kuwait", value: "KW" },
  { title: "Qatar", value: "QA" },
  { title: "Bahrain", value: "BH" },
];

// A client the studio worked with. It never shows on its own, so it has no
// market, visible or order fields. Its logo shows only once approved.
export const client = defineType({
  name: "client",
  title: "Client",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "country",
      title: "Country",
      type: "string",
      options: { list: countries },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "logo",
      title: "Logo",
      type: "image",
      description: "Its alt text is always the client name.",
    }),
    defineField({
      name: "logoApproved",
      title: "Logo approved for use",
      type: "boolean",
      description:
        "Turn on only after the client agrees. Until then the site shows the name, never the logo.",
      initialValue: false,
    }),
    defineField({
      name: "website",
      title: "Website",
      type: "url",
      validation: (rule) => rule.uri({ scheme: ["http", "https"] }),
    }),
    defineField({
      name: "sector",
      title: "Sector",
      type: "reference",
      to: [{ type: "sector" }],
    }),
  ],
  preview: {
    select: { ar: "name.ar", en: "name.en", country: "country", media: "logo" },
    prepare: ({ ar, en, country, media }) => ({
      title: ar || en || "Untitled",
      subtitle: [en, country].filter(Boolean).join(" · "),
      media,
    }),
  },
});
