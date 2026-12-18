import { defineField, defineType } from "sanity";

import { requireLocales } from "../shared/validation";

// An image with alt text in both languages, unless it is marked decorative.
// A field that must hold an image adds `requireImage` as its rule.
export const accessibleImage = defineType({
  name: "accessibleImage",
  title: "Image",
  type: "object",
  fields: [
    defineField({
      name: "image",
      title: "Image",
      type: "image",
      options: { hotspot: true },
    }),
    defineField({
      name: "alt",
      title: "Alt text",
      type: "localeString",
      description: "What the image shows, for people who cannot see it.",
      hidden: ({ parent }) => parent?.decorative === true,
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as
            { decorative?: boolean; image?: { asset?: unknown } } | undefined;
          if (parent?.decorative === true || !parent?.image?.asset) return true;
          return requireLocales(value);
        }),
    }),
    defineField({
      name: "decorative",
      title: "Decorative only",
      type: "boolean",
      description: "Turn on only when the image adds nothing to the meaning.",
      initialValue: false,
    }),
    // Stand in media (spec 0019.3, AC-R6): allowed only in development and
    // listed for replacement before launch.
    defineField({
      name: "standIn",
      title: "Stand in",
      type: "boolean",
      description:
        "Turn on when this is a stand in photo or frame, not the client's own. It must be replaced before launch.",
      initialValue: false,
    }),
    defineField({
      name: "standInSource",
      title: "Stand in source",
      type: "url",
      description: "The license page or where the owner got it.",
      hidden: ({ parent }) => parent?.standIn !== true,
      validation: (rule) =>
        rule.custom((value, context) => {
          const parent = context.parent as { standIn?: boolean } | undefined;
          return parent?.standIn === true && !value
            ? "Add the source of the stand in."
            : true;
        }),
    }),
  ],
  preview: {
    select: { media: "image", title: "alt.en", subtitle: "alt.ar" },
  },
});
