import type { Locale } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import { SystemsLive } from "./gate";
import { Phone } from "./phone";
import { phonePicture } from "./pictures";
import { Signal } from "./signal";
import { clockText, openingTimes, slotAt } from "./slots";
import type { AppWords, SystemsWords } from "./words";

/** Any day will do: only the time is written. */
const someDay = new Date(2026, 0, 1).getTime();
/** The iPhone's wheel, and which of the times each system has chosen. */
const wheel = [9, 9.5, 10.5, 12, 14] as const;
const chosen = { ios: 2, android: 1 } as const;

/** One screen, with the controls as the system draws them. */
function SystemScreen({
  system,
  locale,
  app,
  words,
}: {
  system: "ios" | "android";
  locale: Locale;
  app: AppWords;
  words: SystemsWords["screen"];
}) {
  const times = system === "ios" ? wheel : openingTimes;
  return (
    <div className={`ma-system ma-${system}`}>
      <div className="ma-system-bar">
        <span>10:30</span>
        <i />
        <Signal />
      </div>
      <p className="ma-system-title">
        <i />
        <b>{words.title}</b>
      </p>
      <p className="ma-field">
        <span>{app.service}</span>
        <b>{app.services.oil.name}</b>
      </p>
      <p className="ma-field">
        <span>{app.day}</span>
        <b>{app.tomorrow}</b>
      </p>
      <p className="ma-system-label">{app.time}</p>
      <div className="ma-system-times">
        {times.map((time, i) => (
          <span key={time} data-on={i === chosen[system] || undefined}>
            <bdi>{clockText(locale, slotAt(someDay, time))}</bdi>
          </span>
        ))}
      </div>
      <p className="ma-field ma-remind">
        <span>{words.remind}</span>
        <i />
      </p>
      <p className="ma-system-go">{app.confirm}</p>
      <div className="ma-system-tabs">
        <span data-on="">{app.tabs.book}</span>
        <span>{app.tabs.mine}</span>
      </div>
      <i className="ma-system-end" />
    </div>
  );
}

/** One app on two systems (spec 0023.3, AC-M7). */
export function Systems({
  locale,
  words,
  app,
}: {
  locale: Locale;
  words: SystemsWords;
  app: AppWords;
}) {
  const screen = { locale, app, words: words.screen };
  return (
    <section
      aria-labelledby="ma-systems"
      className="web-section wa-raised ma-systems"
    >
      <div className="web-wrap">
        <div className="ma-tell">
          <h2 id="ma-systems" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
          <ul>
            {words.list.map(({ title, text }) => (
              <li key={title}>
                <h3 className="web-h3">{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="ma-both">
          <b>{words.names.ios}</b>
          <SystemsLive label={words.drag}>
            <Phone picture={<PictureFiles picture={phonePicture} alt="" />}>
              <SystemScreen system="android" {...screen} />
              <SystemScreen system="ios" {...screen} />
            </Phone>
          </SystemsLive>
          <b>{words.names.android}</b>
        </div>
      </div>
    </section>
  );
}
