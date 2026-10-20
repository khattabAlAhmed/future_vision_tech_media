import { defineField, defineType } from "sanity";

import {
  fileAssetRule,
  minWidthWarning,
  requireImage,
} from "../shared/validation";

const mb = 1024 * 1024;

// A short silent background clip, like the home hero (spec 0007, AC-14).
// It plays only at the full motion level; everyone else sees the poster.
export const ambientVideo = defineType({
  name: "ambientVideo",
  title: "Background clip",
  type: "object",
  fields: [
    defineField({
      name: "mp4",
      title: "MP4 clip",
      type: "file",
      options: { accept: "video/mp4" },
      description:
        "At most 4 MB. Compress it first: 720p, H.264, CRF 28, no audio, 6 to 12 seconds, with +faststart. For example: ffmpeg -i in.mov -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -an -t 12 -movflags +faststart clip.mp4",
      validation: (rule) =>
        rule
          .required()
          .custom((value, context) =>
            fileAssetRule({ mimeType: "video/mp4", maxBytes: 4 * mb })(
              value,
              context,
            ),
          ),
    }),
    defineField({
      name: "webm",
      title: "WebM clip (optional)",
      type: "file",
      options: { accept: "video/webm" },
      description:
        "At most 3 MB. A smaller copy browsers that support it play first.",
      validation: (rule) =>
        rule.custom((value, context) =>
          fileAssetRule({ mimeType: "video/webm", maxBytes: 3 * mb })(
            value,
            context,
          ),
        ),
    }),
    defineField({
      name: "poster",
      title: "Poster",
      type: "accessibleImage",
      description:
        "The still everyone sees first, and the only image on light and still motion levels.",
      validation: (rule) => [
        rule.custom(requireImage),
        rule.custom(minWidthWarning(1600)).warning(),
      ],
    }),
  ],
  preview: {
    select: { media: "poster.image" },
    prepare: ({ media }) => ({ title: "Background clip", media }),
  },
});
