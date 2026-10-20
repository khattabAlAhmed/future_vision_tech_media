import { orderRankField as pluginOrderRankField } from "@sanity/orderable-document-list";
import { defineField } from "sanity";

// Common fields every listable type shares. Pure functions returning field
// definitions, so each type gets the same names, defaults and rules.

export const markets = [
  { title: "All", value: "all" },
  { title: "Yemen", value: "ye" },
  { title: "Saudi Arabia", value: "sa" },
];

export function marketField() {
  return defineField({
    name: "market",
    title: "Market",
    type: "string",
    description: "Which version of the site shows this item.",
    options: { list: markets, layout: "radio", direction: "horizontal" },
    initialValue: "all",
    validation: (rule) => rule.required(),
  });
}

export function visibleField() {
  return defineField({
    name: "visible",
    title: "Visible on the site",
    type: "boolean",
    description: "Off keeps the item hidden even after it is published.",
    initialValue: false,
  });
}

/** Drag and drop order, set by the orderable list in the Studio. */
export function orderRankField(type: string) {
  return pluginOrderRankField({ type, newItemPosition: "after" });
}

export function showOnHomeField() {
  return defineField({
    name: "showOnHome",
    title: "Show on home",
    type: "boolean",
    initialValue: false,
  });
}

export const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

/** Lowercase Latin letters, digits and single hyphens. */
export function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 96);
}

/** One slug shared by both languages, generated from the English title. */
export function slugField() {
  return defineField({
    name: "slug",
    title: "Slug",
    type: "slug",
    description:
      "Part of the page address, shared by both languages. Changing it after publishing breaks shared links: add a redirect under Redirects.",
    options: { source: "title.en", slugify, maxLength: 96 },
    validation: (rule) =>
      rule.required().custom((value) => {
        const current = value?.current;
        if (!current) return true;
        return slugPattern.test(current)
          ? true
          : "Use lowercase Latin letters, digits and single hyphens only.";
      }),
  });
}

/** The fields every listable type shares: market, visible and order. */
export function commonFields(type: string) {
  return [marketField(), visibleField(), orderRankField(type)];
}

/** Preview: Arabic title, then English title, market and a hidden marker. */
export function listPreview(titlePath = "title") {
  return {
    select: {
      ar: `${titlePath}.ar`,
      en: `${titlePath}.en`,
      market: "market",
      visible: "visible",
    },
    prepare: ({
      ar,
      en,
      market,
      visible,
    }: {
      ar?: string;
      en?: string;
      market?: string;
      visible?: boolean;
    }) => ({
      title: ar || en || "Untitled",
      subtitle: [en, market, visible ? null : "hidden"]
        .filter(Boolean)
        .join(" · "),
    }),
  };
}
