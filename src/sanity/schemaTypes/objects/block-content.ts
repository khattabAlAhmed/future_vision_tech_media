import { defineArrayMember, defineField, defineType } from "sanity";

import { linkSchemes } from "../shared/validation";

// Rich text for one language. `localeBlockContent` pairs two of these.
export const blockContent = defineType({
  name: "blockContent",
  title: "Rich text",
  type: "array",
  of: [
    defineArrayMember({
      type: "block",
      styles: [
        { title: "Normal", value: "normal" },
        { title: "Heading 2", value: "h2" },
        { title: "Heading 3", value: "h3" },
      ],
      lists: [
        { title: "Bullet", value: "bullet" },
        { title: "Numbered", value: "number" },
      ],
      marks: {
        decorators: [
          { title: "Strong", value: "strong" },
          { title: "Emphasis", value: "em" },
        ],
        annotations: [
          defineArrayMember({
            name: "link",
            title: "Link",
            type: "object",
            fields: [
              defineField({
                name: "href",
                title: "URL",
                type: "url",
                description: "A full link: https://, mailto: or tel:.",
                // No relative links and no `#`: a link must go somewhere real.
                validation: (rule) =>
                  rule.required().uri({ scheme: linkSchemes }),
              }),
            ],
          }),
        ],
      },
    }),
  ],
});
