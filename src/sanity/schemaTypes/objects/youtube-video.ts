import { defineField, defineType } from "sanity";

import { requireLocales } from "../shared/validation";

const youtubePattern =
  /^https:\/\/(?:www\.)?(?:youtube\.com\/(?:watch\?v=|embed\/)|youtu\.be\/)[\w-]{6,}/;

// A full length video on YouTube, played through the site's own player.
export const youtubeVideo = defineType({
  name: "youtubeVideo",
  title: "YouTube video",
  type: "object",
  fields: [
    defineField({
      name: "url",
      title: "YouTube URL",
      type: "url",
      validation: (rule) =>
        rule
          .required()
          .custom((value) =>
            typeof value !== "string" || youtubePattern.test(value)
              ? true
              : "Use a youtube.com/watch, youtu.be or youtube.com/embed link.",
          ),
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
  ],
  preview: {
    select: { title: "title.en", subtitle: "url" },
  },
});
