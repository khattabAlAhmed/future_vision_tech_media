import type { Locale } from "@/lib/i18n/editions";

import type { Machine } from "./machine-state";
import { fill } from "./parts";
import type { MachineWords } from "./words";

const commas: Record<Locale, string> = { ar: "، ", en: ", " };

/** Names in a row, as the language writes them. */
export const listed = (names: readonly string[], locale: Locale) =>
  names.join(commas[locale]);

/** The line under the machine: what just happened, with its names filled in. */
export function sentenceOf(
  { said, field, role }: Machine,
  words: MachineWords,
  locale: Locale,
): string {
  const own = words.fields[field];
  const names = (said.parts ?? []).map((part) => own[part].name);
  return fill(words.say[said.name], {
    field: own.name,
    role: own.roles[role],
    part: names[0] ?? "",
    parts: listed(names, locale),
  });
}
