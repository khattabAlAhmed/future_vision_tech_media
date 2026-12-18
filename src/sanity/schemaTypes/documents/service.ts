import { createElement } from "react";
import { defineArrayMember, defineField, defineType } from "sanity";

import { ServiceGlyph } from "@/components/brand/glyph";
import {
  builtServiceGlyphs,
  seenServiceGlyphs,
  serviceGlyphsFor,
} from "@/lib/brand/glyph-names";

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

type ServiceDoc = { side?: string } | undefined;
const sideOf = (document: unknown) => (document as ServiceDoc)?.side;
const notBuilt = ({ document }: { document?: unknown }) =>
  sideOf(document) !== "built";
const notSeen = ({ document }: { document?: unknown }) =>
  sideOf(document) !== "seen";

const countOf = (value: unknown) => (Array.isArray(value) ? value.length : 0);

// A title and a text in both languages, for deliverables (spec 0019, AC-6).
const titledItem = (name: string, title: string, max: [number, number]) =>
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
          rule.custom(maxLocaleLength(max[0])),
        ],
      }),
      defineField({
        name: "text",
        title: "Text",
        type: "localeText",
        validation: (rule) => [
          rule.custom(requireLocales),
          rule.custom(maxLocaleLength(max[1])),
        ],
      }),
    ],
    preview: { select: { title: "title.en", subtitle: "text.en" } },
  });

// One service under Built (tech) or Seen (media). Work and FAQ point here.
// The door fields of spec 0019 (AC-6) show only for their own door.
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
    defineField({
      name: "layer",
      title: "Layer",
      type: "string",
      description:
        "Where this service sits in the Built system: what people use, the logic behind it, or the ground it runs on.",
      options: {
        list: [
          { title: "Interfaces (what people use)", value: "interfaces" },
          { title: "Logic (what makes it work)", value: "logic" },
          { title: "Ground (what it runs on)", value: "ground" },
        ],
        layout: "radio",
      },
      hidden: notBuilt,
      validation: (rule) =>
        rule.custom((value, context) =>
          sideOf(context.document) === "built" && !value
            ? "Pick the layer for a Built service."
            : true,
        ),
    }),
    defineField({
      name: "glyph",
      title: "Glyph",
      type: "string",
      description:
        "The small drawn icon for this service. Leave empty to use the door mark.",
      options: {
        list: [
          ...builtServiceGlyphs.map((g) => ({
            value: g.value,
            title: `Built · ${g.title}`,
          })),
          ...seenServiceGlyphs.map((g) => ({
            value: g.value,
            title: `Seen · ${g.title}`,
          })),
        ],
      },
      validation: (rule) =>
        rule.custom((value, context) => {
          const side = sideOf(context.document);
          if (!value || (side !== "built" && side !== "seen")) return true;
          return serviceGlyphsFor(side).includes(value)
            ? true
            : `Pick a ${side === "built" ? "Built" : "Seen"} glyph for this service.`;
        }),
    }),
    defineField({
      name: "specs",
      title: "Spec sheet",
      type: "array",
      description: "Up to 8 short facts, such as Stack or Delivery.",
      hidden: notBuilt,
      of: [
        defineArrayMember({
          name: "spec",
          title: "Spec",
          type: "object",
          fields: [
            defineField({
              name: "label",
              title: "Label",
              type: "localeString",
              validation: (rule) => [
                rule.custom(requireLocales),
                rule.custom(maxLocaleLength(40)),
              ],
            }),
            defineField({
              name: "value",
              title: "Value",
              type: "localeString",
              validation: (rule) => [
                rule.custom(requireLocales),
                rule.custom(maxLocaleLength(80)),
              ],
            }),
          ],
          preview: { select: { title: "label.en", subtitle: "value.en" } },
        }),
      ],
      validation: (rule) => rule.max(8),
    }),
    defineField({
      name: "deliverables",
      title: "Deliverables",
      type: "array",
      description: "Up to 8 things the client receives.",
      of: [titledItem("deliverable", "Deliverable", [60, 160])],
      validation: (rule) => rule.max(8),
    }),
    defineField({
      name: "stills",
      title: "Stills",
      type: "array",
      description: "3 to 12 frames from the work, or none.",
      hidden: notSeen,
      of: [defineArrayMember({ type: "accessibleImage" })],
      validation: (rule) =>
        rule.custom((value, context) => {
          if (sideOf(context.document) !== "seen") return true;
          const count = countOf(value);
          return count === 0 || (count >= 3 && count <= 12)
            ? true
            : "Add 3 to 12 stills, or leave the list empty.";
        }),
    }),
    defineField({
      name: "reel",
      title: "Reel",
      type: "youtubeVideo",
      description: "This service's reel on YouTube. Leave empty for none.",
      hidden: notSeen,
    }),
    defineField({ name: "seo", title: "SEO", type: "seo" }),
    showOnHomeField(),
    ...commonFields("service"),
  ],
  // The list shows each service's glyph (spec 0019.2, AC-G4); a service with
  // none shows its door mark, as on the site.
  preview: {
    select: { ...listPreview().select, side: "side", glyph: "glyph" },
    prepare: ({
      side,
      glyph,
      ...rest
    }: {
      ar?: string;
      en?: string;
      market?: string;
      visible?: boolean;
      side?: string;
      glyph?: string;
    }) => ({
      ...listPreview().prepare(rest),
      media:
        side === "built" || side === "seen"
          ? createElement(ServiceGlyph, { glyph, side, size: "lg" })
          : undefined,
    }),
  },
});
