import { defineField, defineType } from "sanity";

import { durationPattern } from "@/lib/media/time";
import { parseYouTubeId } from "@/lib/media/youtube";

import { minWidthWarning, requireLocales } from "../shared/validation";

// A full length video on YouTube, played through the site's own player
// (spec 0007). The URL rule is the same reader the player uses.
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
            value === undefined || parseYouTubeId(value) !== null
              ? true
              : "Use a https link in one of these forms: youtube.com/watch?v=…, youtube.com/embed/… or youtu.be/…. Shorts, live and playlist links can't play here.",
          ),
    }),
    defineField({
      name: "title",
      title: "Title",
      type: "localeString",
      validation: (rule) => rule.custom(requireLocales),
    }),
    defineField({
      name: "poster",
      title: "Poster",
      type: "accessibleImage",
      description:
        "Shown before play. Leave it empty to use the YouTube thumbnail (16:9 places only).",
      validation: (rule) => rule.custom(minWidthWarning(1600)).warning(),
    }),
    defineField({
      name: "duration",
      title: "Duration",
      type: "string",
      description: "Shown on the poster before play, like 2:45 or 1:02:45.",
      validation: (rule) =>
        rule.custom((value) =>
          value === undefined || value === "" || durationPattern.test(value)
            ? true
            : "Use m:ss or h:mm:ss, for example 2:45 or 1:02:45.",
        ),
    }),
  ],
  preview: {
    select: { title: "title.en", subtitle: "url" },
  },
});
