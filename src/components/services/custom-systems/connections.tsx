import { LightsLive } from "./gate";
import { Tube, withVars } from "./parts";
import type { LinksWords } from "./words";

/** What the system can be linked to, on one rail with six sockets. (AC-C9) */
export function Connections({ words }: { words: LinksWords }) {
  return (
    <section
      aria-labelledby="cs-links"
      className="cs-links web-section"
      data-tone="dark"
    >
      <div className="web-wrap">
        <div>
          <h2 id="cs-links" className="web-h2">
            {words.title}
          </h2>
          <p>{words.text}</p>
        </div>
        <LightsLive>
          <Tube kind="wide" path="M0 0V100H50V0" />
          <Tube kind="tall" path="M50 0V100" />
          <ul>
            {words.items.map(({ title, text }, i) => (
              <li key={title}>
                <i style={withVars({ "--i": i })} />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </LightsLive>
      </div>
    </section>
  );
}
