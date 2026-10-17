import { defineArrayMember, defineField, defineType } from "sanity";

import {
  bothOrNeither,
  internationalPhone,
  requireLocales,
} from "../shared/validation";

// The shared numbers. They live only here and every page reads them from here.
const statFields = [
  { name: "projects", title: "Projects delivered" },
  { name: "yearsExperience", title: "Years of experience" },
  { name: "clients", title: "Clients served" },
  { name: "markets", title: "Markets served" },
  { name: "teamSize", title: "Team size" },
].map(({ name, title }) =>
  defineField({
    name,
    title,
    type: "number",
    validation: (rule) => rule.required().integer().min(0),
  }),
);

// One document with the fixed id `siteSettings`, registered as a singleton
// in sanity.config.ts.
export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  groups: [
    { name: "brand", title: "Brand", default: true },
    { name: "contact", title: "Contact" },
    { name: "stats", title: "Numbers" },
    { name: "seo", title: "SEO" },
    { name: "sa", title: "Saudi version" },
  ],
  fields: [
    defineField({
      name: "brandFull",
      title: "Full name",
      type: "localeString",
      group: "brand",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "brandShort",
      title: "Short name",
      type: "localeString",
      group: "brand",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "headline",
      title: "Headline",
      type: "localeString",
      group: "brand",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "supportingLine",
      title: "Supporting line",
      type: "localeText",
      group: "brand",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "email",
      title: "Email",
      type: "string",
      group: "contact",
      validation: (rule) => rule.required().email(),
    }),
    defineField({
      name: "phone",
      title: "Phone",
      type: "string",
      group: "contact",
      validation: (rule) => rule.required().custom(internationalPhone),
    }),
    defineField({
      name: "whatsapp",
      title: "WhatsApp",
      type: "string",
      group: "contact",
      validation: (rule) => rule.required().custom(internationalPhone),
    }),
    defineField({
      name: "socialLinks",
      title: "Social links",
      type: "array",
      group: "contact",
      of: [defineArrayMember({ type: "socialLink" })],
    }),
    defineField({
      name: "stats",
      title: "Shared numbers",
      type: "object",
      group: "stats",
      description:
        "Entered once and shown everywhere, in both languages. Never type these numbers anywhere else.",
      fields: statFields,
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "defaultSeo",
      title: "Default SEO",
      type: "object",
      group: "seo",
      description: "Used when a page has no SEO values of its own.",
      fields: [
        defineField({
          name: "description",
          title: "Description",
          type: "localeText",
          validation: (rule) => rule.custom(requireLocales),
        }),
        defineField({
          name: "shareImage",
          title: "Share image",
          type: "image",
          validation: (rule) => rule.required(),
        }),
      ],
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "sa",
      title: "Saudi version overrides",
      type: "object",
      group: "sa",
      description:
        "Shown on the Saudi version (/sa) when filled. Leave a field empty to use the default.",
      fields: [
        defineField({
          name: "phone",
          title: "Phone",
          type: "string",
          validation: (rule) => rule.custom(internationalPhone),
        }),
        defineField({
          name: "whatsapp",
          title: "WhatsApp",
          type: "string",
          validation: (rule) => rule.custom(internationalPhone),
        }),
        defineField({
          name: "headline",
          title: "Headline",
          type: "localeString",
          validation: (rule) => rule.custom(bothOrNeither),
        }),
        defineField({
          name: "supportingLine",
          title: "Supporting line",
          type: "localeText",
          validation: (rule) => rule.custom(bothOrNeither),
        }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({ title: "Site settings" }),
  },
});
