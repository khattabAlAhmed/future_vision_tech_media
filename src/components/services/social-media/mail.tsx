import type { Locale } from "@/lib/i18n/editions";

import { MailLive } from "./gate";
import { Iso } from "./parts";
import { messageBoxes } from "./plan";
import type { MailWords } from "./words";

/**
 * Comments and messages (AC-H11). The table is the whole section for a page
 * without code, and mail-live.tsx reads the answers in it.
 */
export function Mail({ locale, words }: { locale: Locale; words: MailWords }) {
  const cell = (text: string) => <Iso text={text} locale={locale} />;
  return (
    <section aria-labelledby="sm-mail" data-tone="dark" className="sm-mail">
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="sm-mail" className="web-h2">
            {words.title}
          </h2>
          <p>
            {words.text} <span className="sm-live">{words.hint}</span>
          </p>
        </div>
      </div>
      <MailLive
        locale={locale}
        messages={words.messages.map(({ text }) => text)}
        boxes={words.boxes}
        labels={{ answer: words.answer, why: words.why }}
      >
        <div className="web-wrap sm-plain">
          <table className="wa-table" aria-labelledby="sm-mail">
            <thead>
              <tr>
                <th scope="col">{words.title}</th>
                <td />
                <th scope="col">{words.answer}</th>
                <th scope="col">{words.why}</th>
              </tr>
            </thead>
            <tbody>
              {words.messages.map(({ text, answer, why }, i) => (
                <tr key={text} id={`sm-message-${i}`}>
                  <th scope="row">{cell(text)}</th>
                  <td>{words.boxes[messageBoxes[i] ?? "us"]}</td>
                  <td data-name={answer ? words.answer : undefined}>
                    {answer ? cell(answer) : null}
                  </td>
                  <td data-name={words.why}>{cell(why)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </MailLive>
      <i className="sm-frieze" />
    </section>
  );
}
