import { defineField, defineType, type ValidationContext } from "sanity";

import { isEdition } from "@/lib/i18n/editions";

// Redirects for changed slugs and old site addresses (spec 0006, AC-12).
// Checked only when a path would otherwise 404, so a live page is never
// redirected. Not listable: no market, visible or order fields.

const fromPattern = /^\/[^\s?#A-Z]*$/;
const toPattern = /^\/(?!\/)[^\s\\?#A-Z]*$/;

function firstSegment(path: string): string {
  return path.split("/")[1] ?? "";
}

function isExact(context: ValidationContext): boolean {
  const document = context.document as { exact?: unknown } | undefined;
  return document?.exact === true;
}

/** `from`: a site path, written after the edition unless `exact`. */
export function fromRule(value: unknown, exact: boolean): true | string {
  if (typeof value !== "string" || value === "") return "Required.";
  if (!fromPattern.test(value)) {
    return "Start with / and use no spaces, ?, # or capital letters.";
  }
  if (!exact && isEdition(firstSegment(value))) {
    return "Write the path after the language, for example /old-page, or turn on Exact.";
  }
  return true;
}

/** `to`: a path on this site; after the edition, or with one when `exact`. */
export function toRule(
  value: unknown,
  exact: boolean,
  from: unknown,
): true | string {
  if (typeof value !== "string" || value === "") return "Required.";
  if (!toPattern.test(value)) {
    return "Start with a single / and use no spaces, \\, ?, # or capital letters.";
  }
  const edition = isEdition(firstSegment(value));
  if (exact && !edition) {
    return "An exact redirect goes to a full path, for example /ar/services.";
  }
  if (!exact && edition) {
    return "Write the path after the language, for example /services, or turn on Exact.";
  }
  if (value === from) return "The target is the same as the old path.";
  return true;
}

const apiVersion = "2026-10-01";

/** Published id, so a draft and its published copy count as one document. */
function baseId(context: ValidationContext): string {
  return (context.document?._id ?? "").replace(/^drafts\./, "");
}

export const redirect = defineType({
  name: "redirect",
  title: "Redirect",
  type: "document",
  fields: [
    defineField({
      name: "from",
      title: "Old path",
      type: "string",
      description:
        "The path after the language, for example /services/old-name. With Exact on, the whole old address, for example /about-us.",
      validation: (rule) => [
        rule.custom((value, context) => fromRule(value, isExact(context))),
        rule.custom(async (value, context) => {
          if (typeof value !== "string" || value === "") return true;
          const id = baseId(context);
          const count = await context
            .getClient({ apiVersion })
            .fetch<number>(
              `count(*[_type == "redirect" && from == $from && !(_id in [$id, $draft])])`,
              { from: value, id, draft: `drafts.${id}` },
            );
          return count === 0
            ? true
            : "Another redirect already uses this path.";
        }),
      ],
    }),
    defineField({
      name: "exact",
      title: "Exact",
      type: "boolean",
      description:
        "On for an old site address: the old path and the target are matched as written, with no language.",
      initialValue: false,
    }),
    defineField({
      name: "to",
      title: "New path",
      type: "string",
      description:
        "The path after the language, for example /services/new-name, or / for the home page. With Exact on, a full path such as /ar/services.",
      validation: (rule) => [
        rule.custom((value, context) =>
          toRule(
            value,
            isExact(context),
            (context.document as { from?: unknown } | undefined)?.from,
          ),
        ),
        rule
          .custom(async (value, context) => {
            if (typeof value !== "string" || value === "") return true;
            const id = baseId(context);
            const count = await context
              .getClient({ apiVersion })
              .fetch<number>(
                `count(*[_type == "redirect" && from == $to && !(_id in [$id, $draft])])`,
                { to: value, id, draft: `drafts.${id}` },
              );
            return count === 0
              ? true
              : "Another redirect starts from this path. Visitors are sent only one step, so point straight to the final page.";
          })
          .warning(),
      ],
    }),
    defineField({
      name: "permanent",
      title: "Permanent",
      type: "boolean",
      description:
        "On for a page that moved for good (308). Off for a short term move (307).",
      initialValue: true,
    }),
    defineField({
      name: "note",
      title: "Note",
      type: "string",
      description: "Why this redirect exists. Only editors see it.",
    }),
  ],
  preview: {
    select: { from: "from", to: "to", exact: "exact" },
    prepare: ({
      from,
      to,
      exact,
    }: {
      from?: string;
      to?: string;
      exact?: boolean;
    }) => ({
      title: `${from ?? "?"} → ${to ?? "?"}`,
      subtitle: exact ? "Exact" : "After the language",
    }),
  },
});
