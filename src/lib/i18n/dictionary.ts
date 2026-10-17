import { getEdition } from "./current";
import { ar } from "./dictionaries/ar";
import { en } from "./dictionaries/en";
import type { Locale, Market } from "./editions";

/** The shared numbers the proof line shows (managed content, spec 0002). */
export interface ProofNumbers {
  projects: number;
  years: number;
  clients: number;
}

// All UI text lives here, in two files checked against one shape, so a
// missing key fails `npm run typecheck`. Saudi wording comes from the CMS
// override, never from here. Language names live in editions.ts.
export interface Dictionary {
  /** Accessible name of the market switch. */
  marketSwitchLabel: string;
  market: Record<Market, string>;
  notFound: {
    title: string;
    body: string;
    home: string;
    otherLanguage: string;
  };
  proofLine: (numbers: ProofNumbers) => string;
}

const dictionaries: Record<Locale, Dictionary> = { ar, en };

export function dictionaryFor(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** The dictionary for the edition being rendered (server only). */
export async function getDictionary(): Promise<Dictionary> {
  const { locale } = await getEdition();
  return dictionaryFor(locale);
}
