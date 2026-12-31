import type { Locale } from "@/lib/i18n/editions";

import { partNames, type FieldName, type PartName } from "./machine-state";
import { listed } from "./sentence";
import type { FieldWords, PaperWords } from "./words";

// The request sheet and the message it becomes (spec 0023.5, AC-C5). Pure.
// Nothing here sends anything: the visitor's own app opens with the message.

export interface PaperLine {
  name: string;
  values: readonly string[];
}

/** The lines on the sheet. Without any part it has no line for the parts. */
export function paperLines(
  { field, parts }: { field: FieldName; parts: readonly PartName[] },
  words: PaperWords,
  fields: Record<FieldName, FieldWords>,
): PaperLine[] {
  const own = fields[field];
  return [
    { name: words.field, values: [own.name] },
    {
      name: words.parts,
      values: partNames
        .filter((part) => parts.includes(part))
        .map((part) => own[part].name),
    },
    { name: words.roles, values: own.roles },
  ].filter(({ values }) => values.length > 0);
}

/** The sheet as text, with each of its lines on a line of its own. */
export const messageOf = (
  title: string,
  lines: readonly PaperLine[],
  locale: Locale,
): string =>
  [
    title,
    ...lines.map(({ name, values }) => `${name}: ${listed(values, locale)}`),
  ].join("\n");
