import type { Locale } from "@/lib/i18n/editions";

import { FilesLive } from "./gate";
import { Mixed } from "./parts";
import { people } from "./people";
import type { FilesWords } from "./words";

const labelNames = ["file", "use", "know"] as const;

/** Which file goes to whom, drawn in the visitor's own glass (AC-B9). */
export const Files = ({
  words,
  locale,
}: {
  words: FilesWords;
  locale: Locale;
}) => (
  <section
    aria-labelledby="bi-files"
    className="bi-files web-section"
    data-tone="dark"
  >
    <div className="web-wrap">
      <div className="web-head">
        <h2 id="bi-files" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <FilesLive words={words} locale={locale} />
      <table className="bi-plain">
        <thead>
          <tr>
            <th scope="col">{words.ask}</th>
            {labelNames.map((name) => (
              <th key={name} scope="col">
                {words.labels[name]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {people.map((person) => (
            <tr key={person}>
              <th scope="row">{words.people[person].who}</th>
              {labelNames.map((name) => (
                <td key={name} data-label={words.labels[name]}>
                  <Mixed text={words.people[person][name]} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  </section>
);
