import { createElement } from "react";
import { defineArrayMember, defineField, defineType } from "sanity";

import { ServiceGlyph } from "@/components/brand/icons/brand-icon";
import {
  planNames,
  type PlanName,
} from "@/components/services/web-development/plans";
import {
  builtServiceGlyphs,
  seenServiceGlyphs,
  serviceGlyphsFor,
} from "@/lib/brand/glyph-names";
import { servicePages, servicePagesFor } from "@/lib/services/page-names";

import { ServicePageInput } from "../inputs/service-page-input";
import {
  commonFields,
  listPreview,
  showOnHomeField,
  slugField,
} from "../shared/fields";
import {
  bothOrNeither,
  maxLocaleLength,
  minWidthWarning,
  requireImage,
  requireLocales,
} from "../shared/validation";

type ServiceDoc = { side?: string; page?: string } | undefined;
const sideOf = (document: unknown) => (document as ServiceDoc)?.side;
const pageOf = (document: unknown) => (document as ServiceDoc)?.page;
const notBuilt = ({ document }: { document?: unknown }) =>
  sideOf(document) !== "built";
const notSeen = ({ document }: { document?: unknown }) =>
  sideOf(document) !== "seen";

const countOf = (value: unknown) => (Array.isArray(value) ? value.length : 0);

// Which fields a service shows (spec 0023). A main page brings fields of its
// own and leaves out the ones only the shared page shows.
type Shown = (document: unknown) => boolean;
const always: Shown = () => true;
const onMainPage: Shown = (document) => Boolean(pageOf(document));
const onSharedPage: Shown = (document) => !pageOf(document);
const onSpecSheet: Shown = (document) =>
  sideOf(document) === "built" && onSharedPage(document);
const onWebPage: Shown = (document) => pageOf(document) === "web-development";

const hiddenUnless =
  (shown: Shown) =>
  ({ document }: { document?: unknown }) =>
    !shown(document);

type RuleContext = { document?: unknown; parent?: unknown };

/**
 * Checks a field only while it shows. Sanity also checks hidden fields, so
 * without this an editor who changes the side or the page could be stopped
 * from publishing by an error they cannot see.
 */
const whileShown =
  (
    shown: Shown,
    check: (value: unknown, context?: RuleContext) => true | string,
  ) =>
  (value: unknown, context?: RuleContext): true | string =>
    shown(context?.document) ? check(value, context) : true;

/** A required short text in both languages, checked while its field shows. */
const requiredText = (
  name: string,
  title: string,
  max: number,
  shown: Shown,
  type: "localeString" | "localeText" = "localeString",
) =>
  defineField({
    name,
    title,
    type,
    validation: (rule) => [
      rule.custom(whileShown(shown, requireLocales)),
      rule.custom(whileShown(shown, maxLocaleLength(max))),
    ],
  });

// A title and a text in both languages, for deliverables (spec 0019, AC-6)
// and the steps of a main page (spec 0023).
const titledItem = (
  name: string,
  title: string,
  max: [number, number],
  shown: Shown = always,
) =>
  defineArrayMember({
    name,
    title,
    type: "object",
    fields: [
      requiredText("title", "Title", max[0], shown),
      requiredText("text", "Text", max[1], shown, "localeText"),
    ],
    preview: { select: { title: "title.en", subtitle: "text.en" } },
  });

/** One line of text in both languages, for the short lists of a main page. */
const textLine = (title: string, max: number, shown: Shown) =>
  defineArrayMember({
    title,
    type: "localeString",
    preview: { select: { title: "en", subtitle: "ar" } },
    validation: (rule) => [
      rule.custom(whileShown(shown, requireLocales)),
      rule.custom(whileShown(shown, maxLocaleLength(max))),
    ],
  });

const atMost = (max: number) => (value: unknown) =>
  countOf(value) <= max ? true : `Use at most ${max}.`;

const comparisonOf = (context: RuleContext | undefined) =>
  context?.parent as Record<string, unknown> | undefined;

// The comparison is all or nothing: rows need both column names, and column
// names need rows. Each side of the rule shows where the gap is.
const columnName = (name: "other" | "ours", title: string) =>
  defineField({
    name,
    title,
    type: "localeString",
    validation: (rule) => [
      rule.custom(
        whileShown(onMainPage, (value, context) =>
          countOf(comparisonOf(context)?.rows) > 0
            ? requireLocales(value)
            : bothOrNeither(value),
        ),
      ),
      rule.custom(whileShown(onMainPage, maxLocaleLength(40))),
    ],
  });

const planTitles: Readonly<Record<PlanName, string>> = {
  company: "Company site",
  charity: "Charity site",
  booking: "Booking site",
  campaign: "Campaign page",
  magazine: "News site or magazine",
  event: "Event site",
};

// One service under Built (tech) or Seen (media). Work and FAQ point here.
// The door fields of spec 0019 (AC-6) show only for their own door, and the
// fields of spec 0023 only when the service has a page of its own.
export const service = defineType({
  name: "service",
  title: "Service",
  type: "document",
  groups: [
    { name: "main", title: "Main", default: true },
    { name: "content", title: "Page content" },
    { name: "media", title: "Art and media" },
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
      name: "side",
      title: "Side",
      type: "string",
      group: "main",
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
      name: "page",
      title: "Page",
      type: "string",
      group: "main",
      description:
        "Leave empty for the shared service page. Pick a page only if it was made for this service: its own fields then open under Page content.",
      options: {
        list: servicePages.map(({ value, title }) => ({ value, title })),
      },
      // Lists only the pages of the service's own side.
      components: { input: ServicePageInput },
      // A stored page of the other side stays in view, so it can be cleared.
      hidden: ({ document, value }) =>
        !value && servicePagesFor(sideOf(document)).length === 0,
      validation: (rule) =>
        rule.custom((value, context) => {
          const page = servicePages.find((entry) => entry.value === value);
          if (!page || page.side === sideOf(context.document)) return true;
          return `The ${page.title} page is for a ${page.side === "built" ? "Built" : "Seen"} service. Choose the empty line to use the shared page, or change the side back.`;
        }),
    }),
    defineField({
      name: "summary",
      title: "Summary",
      type: "localeText",
      group: "main",
      validation: (rule) => [
        rule.custom(requireLocales),
        rule.custom(maxLocaleLength(200)),
      ],
    }),
    defineField({
      name: "body",
      title: "Body",
      type: "localeBlockContent",
      group: "content",
      hidden: hiddenUnless(onSharedPage),
      validation: (rule) =>
        rule.custom(whileShown(onSharedPage, requireLocales)),
    }),
    defineField({
      name: "coverImage",
      title: "Cover image",
      type: "accessibleImage",
      group: "media",
      hidden: hiddenUnless(onSharedPage),
      validation: (rule) => [
        rule.custom(whileShown(onSharedPage, requireImage)),
        rule.custom(whileShown(onSharedPage, minWidthWarning(1600))).warning(),
      ],
    }),
    defineField({
      name: "layer",
      title: "Layer",
      type: "string",
      group: "main",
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
      title: "Art",
      type: "string",
      group: "media",
      description: "Picks this service's scene and its small mark.",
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
      group: "content",
      description: "Up to 8 short facts, such as Stack or Delivery.",
      hidden: hiddenUnless(onSpecSheet),
      of: [
        defineArrayMember({
          name: "spec",
          title: "Spec",
          type: "object",
          fields: [
            requiredText("label", "Label", 40, onSpecSheet),
            requiredText("value", "Value", 80, onSpecSheet),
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
      group: "content",
      description: "Up to 8 things the client receives.",
      of: [titledItem("deliverable", "Deliverable", [60, 160])],
      validation: (rule) => rule.max(8),
    }),
    defineField({
      name: "steps",
      title: "Steps",
      type: "array",
      group: "content",
      description:
        "How this service is done, up to 8 steps in order. Leave empty to show the steps of its side from site settings.",
      hidden: hiddenUnless(onMainPage),
      of: [titledItem("step", "Step", [60, 160], onMainPage)],
      validation: (rule) => rule.custom(whileShown(onMainPage, atMost(8))),
    }),
    defineField({
      name: "costFactors",
      title: "What affects the cost",
      type: "array",
      group: "content",
      description:
        "Up to 8 short points, such as the number of pages. Never a price or a number of money.",
      hidden: hiddenUnless(onMainPage),
      of: [textLine("Point", 100, onMainPage)],
      validation: (rule) => rule.custom(whileShown(onMainPage, atMost(8))),
    }),
    defineField({
      name: "needs",
      title: "What we need from the client",
      type: "array",
      group: "content",
      description:
        "Up to 8 short points, such as the logo files or one person who approves decisions.",
      hidden: hiddenUnless(onMainPage),
      of: [textLine("Point", 100, onMainPage)],
      validation: (rule) => rule.custom(whileShown(onMainPage, atMost(8))),
    }),
    defineField({
      name: "comparison",
      title: "Comparison",
      type: "object",
      group: "content",
      description:
        "Our way beside the usual choice, in 3 to 8 rows. Leave everything empty for no comparison.",
      hidden: hiddenUnless(onMainPage),
      options: { collapsible: true, collapsed: false },
      fields: [
        defineField({
          name: "intro",
          title: "Intro",
          type: "localeText",
          description: "One or two sentences above the table. Optional.",
          validation: (rule) => [
            rule.custom(whileShown(onMainPage, bothOrNeither)),
            rule.custom(whileShown(onMainPage, maxLocaleLength(200))),
          ],
        }),
        columnName("other", "Name of the usual choice"),
        columnName("ours", "Name of our way"),
        defineField({
          name: "rows",
          title: "Rows",
          type: "array",
          of: [
            defineArrayMember({
              name: "row",
              title: "Row",
              type: "object",
              fields: [
                requiredText("label", "What is compared", 40, onMainPage),
                requiredText("other", "The usual choice", 80, onMainPage),
                requiredText("ours", "Our way", 80, onMainPage),
              ],
              preview: { select: { title: "label.en", subtitle: "ours.en" } },
            }),
          ],
          validation: (rule) =>
            rule.custom(
              whileShown(onMainPage, (value, context) => {
                const count = countOf(value);
                const named = [
                  comparisonOf(context)?.other,
                  comparisonOf(context)?.ours,
                ].some((name) => requireLocales(name) === true);
                if (count === 0 && !named) return true;
                return count >= 3 && count <= 8
                  ? true
                  : "Add 3 to 8 rows, or empty the whole comparison.";
              }),
            ),
        }),
      ],
    }),
    defineField({
      name: "kinds",
      title: "Kinds of site",
      type: "array",
      group: "content",
      description:
        "2 to 6 kinds of site the visitor can choose from. Each has its own arrangement of the blocks. Leave empty to hide the section.",
      hidden: hiddenUnless(onWebPage),
      of: [
        defineArrayMember({
          name: "kind",
          title: "Kind of site",
          type: "object",
          fields: [
            defineField({
              name: "plan",
              title: "Arrangement",
              type: "string",
              description: "Which drawing of the blocks this kind uses.",
              options: {
                list: planNames.map((value) => ({
                  value,
                  title: planTitles[value],
                })),
              },
              validation: (rule) =>
                rule.custom(
                  whileShown(onWebPage, (value) =>
                    value ? true : "Pick an arrangement.",
                  ),
                ),
            }),
            requiredText("title", "Title", 60, onWebPage),
            requiredText("text", "Text", 160, onWebPage, "localeText"),
            defineField({
              name: "parts",
              title: "Parts",
              type: "array",
              description:
                "Five short names, in the order a visitor meets them. The last one is the step the visitor came for.",
              of: [textLine("Part", 40, onWebPage)],
              validation: (rule) =>
                rule.custom(
                  whileShown(onWebPage, (value) =>
                    countOf(value) === 5 ? true : "Add exactly 5 parts.",
                  ),
                ),
            }),
          ],
          preview: { select: { title: "title.en", subtitle: "text.en" } },
        }),
      ],
      validation: (rule) => [
        rule.custom(
          whileShown(onWebPage, (value) => {
            const count = countOf(value);
            return count === 0 || (count >= 2 && count <= 6)
              ? true
              : "Add 2 to 6 kinds, or leave the list empty.";
          }),
        ),
        rule.custom(
          whileShown(onWebPage, (value) => {
            const used = (Array.isArray(value) ? value : []).flatMap(
              (kind: { plan?: string }) => (kind.plan ? [kind.plan] : []),
            );
            return new Set(used).size === used.length
              ? true
              : "Use each arrangement once.";
          }),
        ),
      ],
    }),
    defineField({
      name: "stills",
      title: "Stills",
      type: "array",
      group: "media",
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
      group: "media",
      description: "This service's reel on YouTube. Leave empty for none.",
      hidden: notSeen,
    }),
    defineField({ name: "seo", title: "SEO", type: "seo", group: "seo" }),
    { ...showOnHomeField(), group: "main" },
    ...commonFields("service").map((field) => ({ ...field, group: "main" })),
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
          ? createElement(ServiceGlyph, { glyph, side })
          : undefined,
    }),
  },
});
