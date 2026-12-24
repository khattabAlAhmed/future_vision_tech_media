import { defineArrayMember, defineField, defineType } from "sanity";

import { countryMaps } from "@/lib/maps";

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

// One door step (spec 0019, AC-6): a title and a text in both languages.
const doorStep = defineArrayMember({
  name: "doorStep",
  title: "Step",
  type: "object",
  fields: [
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(60)),
      ],
    }),
    defineField({
      name: "text",
      title: "Text",
      type: "localeText",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(280)),
      ],
    }),
  ],
  preview: { select: { title: "title.en", subtitle: "text.en" } },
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
      defineField({
        name: "process",
        title: "Steps",
        type: "array",
        description:
          "How this door works, two to six steps in order. An empty list hides the section.",
        of: [doorStep],
        // A warning, so publishing site settings is never blocked (spec 0019, AC-6).
        validation: (rule) =>
          rule
            .custom((value) => {
              const count = Array.isArray(value) ? value.length : 0;
              return count === 0 || (count >= 2 && count <= 6)
                ? true
                : "Use two to six steps.";
            })
            .warning(),
      }),
      ...(name === "seen"
        ? [
            defineField({
              name: "heroImage",
              title: "Hero still",
              type: "accessibleImage",
              description:
                "The still behind the Seen page's iris. Leave empty to show the Seen picture.",
            }),
          ]
        : []),
    ],
  });

// The About page (spec 0014): the story, how the studio works and its
// written commitments. The page exists only while the story is filled.
const aboutItem = (name: string, title: string, withValue: boolean) =>
  defineArrayMember({
    name,
    title,
    type: "object",
    fields: [
      defineField({
        name: "title",
        title: "Title",
        type: "localeString",
        validation: (rule) => [
          rule.custom(requireLocales),
          rule.custom(maxLocaleLength(60)),
        ],
      }),
      defineField({
        name: "text",
        title: "Text",
        type: "localeText",
        validation: (rule) => [
          rule.custom(requireLocales),
          rule.custom(maxLocaleLength(280)),
        ],
      }),
      ...(withValue
        ? [
            defineField({
              name: "value",
              title: "Promise in a few characters",
              type: "string",
              description:
                "Optional, shared by both languages, for example 24h or 100%. A concrete promise, never a slogan.",
              validation: (rule) => rule.max(8),
            }),
          ]
        : []),
    ],
    preview: { select: { title: "title.en", subtitle: "text.en" } },
  });

const aboutField = defineField({
  name: "about",
  title: "About page",
  type: "object",
  group: "about",
  fields: [
    defineField({
      name: "story",
      title: "Story",
      type: "localeBlockContent",
      description:
        "Since the founding year, in a few short paragraphs. The About page shows only while this is filled; its first paragraph is the lead.",
      validation: (rule) => rule.custom(bothOrNeither),
    }),
    defineField({
      name: "process",
      title: "How we work",
      type: "array",
      description: "Two to six steps, in order.",
      of: [aboutItem("processStep", "Step", false)],
      validation: (rule) => rule.max(6),
    }),
    defineField({
      name: "commitments",
      title: "Commitments",
      type: "array",
      description:
        "Written promises: reply time, delivery, the client owns the files, support.",
      of: [aboutItem("commitment", "Commitment", true)],
      validation: (rule) => rule.max(8),
    }),
  ],
});

// The Working with Gulf clients page (spec 0018): the worries a Gulf client
// has before they ask, one entry per topic. The page exists only while the
// intro is filled and one topic is complete.
export const gulfTopics = [
  { title: "Contracts", value: "contract" },
  { title: "Payment", value: "payment" },
  { title: "Meeting hours", value: "meetings" },
  { title: "Reply time", value: "replyTime" },
  { title: "Remote work", value: "remote" },
] as const;

const gulfField = defineField({
  name: "gulf",
  title: "Working with Gulf clients page",
  type: "object",
  group: "gulf",
  fields: [
    defineField({
      name: "intro",
      title: "Intro",
      type: "localeText",
      description:
        "The page's lead, a few sentences. The page shows only while this and one topic are filled.",
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(400)),
      ],
    }),
    defineField({
      name: "topics",
      title: "Topics",
      type: "array",
      description:
        "Contracts, payment, meeting hours, reply time, remote work, at most one each. Payment says how it works (stages, currency, transfer), never an amount.",
      of: [
        defineArrayMember({
          name: "gulfTopic",
          title: "Topic",
          type: "object",
          fields: [
            defineField({
              name: "topic",
              title: "Topic",
              type: "string",
              options: { list: [...gulfTopics], layout: "radio" },
              validation: (rule) => rule.required(),
            }),
            defineField({
              name: "title",
              title: "Title",
              type: "localeString",
              validation: (rule) => [
                rule.custom(requireLocales),
                rule.custom(maxLocaleLength(80)),
              ],
            }),
            defineField({
              name: "text",
              title: "Text",
              type: "localeText",
              validation: (rule) => [
                rule.custom(requireLocales),
                rule.custom(maxLocaleLength(600)),
              ],
            }),
          ],
          preview: { select: { title: "title.en", subtitle: "topic" } },
        }),
      ],
      validation: (rule) =>
        rule.max(5).custom((topics) => {
          const keys = (topics ?? []).map(
            (item) => (item as { topic?: string }).topic,
          );
          return new Set(keys).size === keys.length
            ? true
            : "Each topic can appear once.";
        }),
    }),
  ],
});

// The country map (spec 0020.3, AC-M6). The coast and the cities are code;
// only the words, the switch and the optional studio city are content.
const mapCopyRules = "Never say office, branch or client.";

const countryMapField = defineField({
  name: "countryMap",
  title: "Country map",
  type: "object",
  group: "map",
  description:
    "The map of the visitor's own country, on the home and contact pages.",
  fields: [
    defineField({
      name: "show",
      title: "Show the map",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "heading",
      title: "Heading",
      type: "localeString",
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(80)),
      ],
    }),
    defineField({
      name: "intro",
      title: "Intro",
      type: "localeText",
      description: `How you work with companies in these cities. ${mapCopyRules}`,
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(280)),
      ],
    }),
  ],
});

const studioCityField = defineField({
  name: "studioCity",
  title: "Studio city",
  type: "string",
  group: "map",
  description:
    "Labels this city as your studio on the Yemen map. Leave empty to show no studio.",
  options: {
    list: countryMaps.YE.cities.map((city) => ({
      value: city.id,
      title: city.name.en,
    })),
  },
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
    { name: "about", title: "About page" },
    { name: "gulf", title: "Gulf clients page" },
    { name: "map", title: "Map" },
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
    aboutField,
    gulfField,
    countryMapField,
    studioCityField,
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
        defineField({
          name: "tagline",
          title: "Tagline",
          type: "localeString",
          description:
            'A short line shown only on the Saudi version, for example "Yemeni talent, Gulf standards". Never name a Saudi office or registration.',
          validation: (rule) => [
            rule.custom(bothOrNeither),
            rule.custom(maxLocaleLength(60)),
          ],
        }),
        defineField({
          name: "countryMapHeading",
          title: "Map heading",
          type: "localeString",
          validation: (rule) => [
            rule.custom(bothOrNeither),
            rule.custom(maxLocaleLength(80)),
          ],
        }),
        defineField({
          name: "countryMapIntro",
          title: "Map intro",
          type: "localeText",
          description: mapCopyRules,
          validation: (rule) => [
            rule.custom(bothOrNeither),
            rule.custom(maxLocaleLength(280)),
          ],
        }),
      ],
    }),
  ],
  preview: {
    prepare: () => ({ title: "Site settings" }),
  },
});
