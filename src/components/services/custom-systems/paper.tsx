import Link from "next/link";

import { VisuallyHidden } from "@/components/ui/visually-hidden";
import type { Locale } from "@/lib/i18n/editions";

import { requestLinks, type Ways } from "../shared/request-links";
import type { Machine } from "./machine-state";
import { Iso } from "./parts";
import { messageOf, paperLines } from "./request";
import type { MachineWords } from "./words";

/** Where the sheet can go, from the published site settings. */
export interface Desk extends Ways {
  /** The contact page, for when there is no number and no address. */
  contactPage: string;
  /** What a screen reader hears after a link that opens a new tab. */
  newTab: string;
}

/**
 * The printed sheet (spec 0023.5, AC-C5, AC-C6): the field, the parts and the
 * roles, and the links that open the visitor's own app with the same words.
 */
export function Paper({
  machine,
  locale,
  words: { paper: words, fields },
  desk,
  onBack,
}: {
  machine: Machine;
  locale: Locale;
  words: MachineWords;
  desk: Desk;
  onBack: () => void;
}) {
  const lines = paperLines(machine, words, fields);
  const message = messageOf(words.title, lines, locale);
  const links = requestLinks(desk, words.title, message);
  return (
    <div
      className="cs-paper"
      role="dialog"
      aria-labelledby="cs-paper"
      tabIndex={-1}
    >
      <h2 id="cs-paper">
        <Iso text={words.title} locale={locale} />
      </h2>
      <dl>
        {lines.map(({ name, values }) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>
              {values.map((value) => (
                <span key={value}>{value} </span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <p>{words.note}</p>
      {links.map(({ way, href }) => (
        <a
          key={way}
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          data-way={way}
        >
          {words[way]} <VisuallyHidden>{desk.newTab}</VisuallyHidden>
        </a>
      ))}
      {links.length === 0 ? (
        <Link href={desk.contactPage}>{words.contact}</Link>
      ) : null}
      <button type="button" onClick={onBack}>
        {words.again}
      </button>
    </div>
  );
}
