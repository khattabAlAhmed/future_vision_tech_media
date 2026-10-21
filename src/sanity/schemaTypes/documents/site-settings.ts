import { defineArrayMember, defineField, defineType } from "sanity";

import {
  bothOrNeither,
  internationalPhone,
  maxLocaleLength,
  requireLocales,
  squareImage,
  yearsMatchFounding,
} from "../shared/validation";

function foundedYearOf(document: unknown): unknown {
  return typeof document === "object" && document !== null
    ? (document as { foundedYear?: unknown }).foundedYear
    : undefined;
}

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
    validation: (rule) =>
      name === "yearsExperience"
        ? [
            rule.required().integer().min(0),
            rule
              .custom((value, context) =>
                yearsMatchFounding(
                  value,
                  foundedYearOf(context.document),
                  new Date().getFullYear(),
                ),
              )
              .warning(),
          ]
        : rule.required().integer().min(0),
  }),
);

// The public Yemen address. The country is the code constant `YE`, never a field.
const addressField = defineField({
  name: "address",
  title: "Address",
  type: "object",
  group: "company",
  description: "The public address in Yemen, used in search results.",
  fields: [
    defineField({
      name: "streetAddress",
      title: "Street",
      type: "localeString",
      validation: (rule) => rule.custom(bothOrNeither),
    }),
    defineField({
      name: "locality",
      title: "City",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "region",
      title: "Governorate",
      type: "localeString",
      validation: (rule) => rule.custom(bothOrNeither),
    }),
    defineField({
      name: "postalCode",
      title: "Postal code",
      type: "string",
    }),
  ],
  validation: (rule) => rule.required(),
});

// The intro line each door shows when it opens in the menu (spec 0009,
// AC-17). Required only blocks publishing, so the singleton stays editable
// until both lines are filled.
const doorIntro = (name: "built" | "seen", title: string) =>
  defineField({
    name,
    title,
    type: "object",
    fields: [
      defineField({
        name: "intro",
        title: "Intro line",
        type: "localeText",
        description: "One line shown when the door opens in the menu",
        validation: (rule) => [
          rule.custom(requireLocales),
          rule.custom(maxLocaleLength(140)),
        ],
      }),
    ],
  });

// One document with the fixed id `siteSettings`, registered as a singleton
// in sanity.config.ts.
export const siteSettings = defineType({
  name: "siteSettings",
  title: "Site settings",
  type: "document",
  groups: [
    { name: "brand", title: "Brand", default: true },
    { name: "doors", title: "Doors" },
    { name: "company", title: "Company" },
    { name: "contact", title: "Contact" },
    { name: "stats", title: "Numbers" },
    { name: "media", title: "Media" },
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
      name: "doors",
      title: "Doors",
      type: "object",
      group: "doors",
      description: "The Built and Seen doors in the site menu.",
      fields: [
        doorIntro("built", "Built (tech)"),
        doorIntro("seen", "Seen (media)"),
      ],
    }),
    defineField({
      name: "foundedYear",
      title: "Founding year",
      type: "number",
      group: "company",
      validation: (rule) =>
        rule.required().integer().min(2000).max(new Date().getFullYear()),
    }),
    defineField({
      name: "logo",
      title: "Logo",
      type: "image",
      group: "company",
      description:
        "A square logo, at least 112×112 pixels. Search engines show it beside the company name.",
      validation: (rule) => rule.custom(squareImage(112)),
    }),
    addressField,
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
      name: "heroClip",
      title: "Hero clip",
      type: "ambientVideo",
      group: "media",
      description:
        "The silent clip behind the home hero. Leave empty to show no clip.",
    }),
    defineField({
      name: "showreel",
      title: "Showreel",
      type: "youtubeVideo",
      group: "media",
      description:
        "The studio showreel on YouTube. Leave empty to show no video.",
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
