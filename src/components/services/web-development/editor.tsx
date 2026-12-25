import type { Locale } from "@/lib/i18n/editions";

import type { ServicePageProps } from "../types";
import type { EditorWords } from "./words";

/** The dashboard to try, beside the page in both languages (AC-W5). */
export function Editor({
  words,
}: Pick<ServicePageProps, "service" | "locale"> & {
  words: EditorWords;
  /** The quote button's text, for the small page in each language. */
  quote: Readonly<Record<Locale, string>>;
}) {
  return (
    <section aria-labelledby="web-editor" className="web-section">
      <div className="web-wrap web-head">
        <h2 id="web-editor" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
    </section>
  );
}
