import { Fragment } from "react";

import type { Note } from "../shared/words";
import { RouteLive } from "./gate";
import type { RouteWords } from "./words";

/** Breaks no line at the dashes of a D-U-N-S number. */
const Whole = ({ text }: { text: string }) =>
  text.split("D-U-N-S").map((part, i) => (
    <Fragment key={i}>
      {i > 0 ? <bdi className="whitespace-nowrap">D-U-N-S</bdi> : null}
      {part}
    </Fragment>
  ));

/** The stops of one line, in order. `line` is the letter its names start with. */
const Stops = ({ line, stops }: { line: string; stops: readonly Note[] }) => (
  <ol>
    {stops.map(({ title, text }, i) => (
      <li key={title} className="ma-stop" data-stop={`${line}${i}`}>
        <i className="ma-ring" />
        <div>
          <h4>{title}</h4>
          <p>
            <Whole text={text} />
          </p>
        </div>
      </li>
    ))}
  </ol>
);

const End = ({ name, words }: { name: "start" | "live"; words: Note }) => (
  <div className={`ma-stop ma-${name}`} data-stop={name}>
    <i className="ma-ring" />
    <div>
      <h3>{words.title}</h3>
      <p>{words.text}</p>
    </div>
  </div>
);

/** From development to both stores, and after it (spec 0023.3, AC-M8, AC-M9). */
export function Route({ words }: { words: RouteWords }) {
  return (
    <section
      aria-labelledby="ma-route"
      className="web-section wa-base ma-route"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="ma-route" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
        <RouteLive>
          <End name="start" words={words.start} />
          {(["a", "b"] as const).map((line) => (
            <section
              key={line}
              aria-labelledby={`ma-store-${line}`}
              className={`ma-store ma-store-${line}`}
            >
              <h3 id={`ma-store-${line}`} className="ma-store-name">
                <span>{words.stores[line].name}</span>
              </h3>
              <Stops line={line} stops={words.stores[line].stops} />
            </section>
          ))}
          <End name="live" words={words.live} />
          <section aria-labelledby="ma-updates" className="ma-updates">
            <h3 id="ma-updates">{words.after}</h3>
            <Stops line="u" stops={words.updates} />
          </section>
        </RouteLive>
        <p className="ma-route-note">
          <Whole text={words.note} />
        </p>
      </div>
    </section>
  );
}
