import { defineField, defineType } from "sanity";

import { commonFields, listPreview } from "../shared/fields";
import {
  bothOrNeither,
  maxLocaleLength,
  requireImage,
  requireLocales,
} from "../shared/validation";

// A team member who agreed to appear on the site.
export const teamMember = defineType({
  name: "teamMember",
  title: "Team member",
  type: "document",
  fields: [
    defineField({
      name: "name",
      title: "Name",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "role",
      title: "Role",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "photo",
      title: "Photo",
      type: "accessibleImage",
      // A portrait always carries meaning, so it can never be decorative.
      validation: (rule) =>
        rule.custom((value) => {
          const decorative =
            typeof value === "object" &&
            value !== null &&
            (value as { decorative?: boolean }).decorative === true;
          return decorative
            ? "A team photo cannot be decorative."
            : requireImage(value);
        }),
    }),
    defineField({
      name: "bio",
      title: "Short bio",
      type: "localeText",
      validation: (rule) => [
        rule.custom(bothOrNeither),
        rule.custom(maxLocaleLength(400)),
      ],
    }),
    ...commonFields("teamMember"),
  ],
  preview: listPreview("name"),
});
