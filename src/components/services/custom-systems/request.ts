import { mailtoHref, whatsappHref } from "@/lib/contact";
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

/** Site settings may hold both ways, one or none. */
export interface Ways {
  whatsapp: string | null;
  email: string | null;
}

/** The addresses that open the visitor's app with the message in it. */
export function requestLinks(
  { whatsapp, email }: Ways,
  title: string,
  message: string,
): { way: keyof Ways; href: string }[] {
  // Mail wants both signs at the end of a line (RFC 6068).
  const body = encodeURIComponent(message.replaceAll("\n", "\r\n"));
  return [
    ...(whatsapp
      ? [{ way: "whatsapp" as const, href: whatsappHref(whatsapp, message) }]
      : []),
    ...(email
      ? [
          {
            way: "email" as const,
            href: `${mailtoHref(email, title)}&body=${body}`,
          },
        ]
      : []),
  ];
}
