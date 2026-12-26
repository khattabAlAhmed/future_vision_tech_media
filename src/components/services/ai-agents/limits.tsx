import type { LimitsWords } from "./words";

/** What the assistant does, passes on, and does not do (AC-A9). */
export const Limits = ({ words }: { words: LimitsWords }) => (
  <section className="aa-limits wa-base" aria-labelledby="aa-limits">
    <div className="web-wrap web-head">
      <h2 id="aa-limits" className="web-h2">
        {words.title}
      </h2>
      <p>{words.text}</p>
    </div>
    <div className="aa-fields" data-tone="light">
      {words.lists.map(({ title, items }) => (
        <div key={title}>
          <h3>{title}</h3>
          <ul>
            {items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </div>
    <p className="web-wrap aa-mistakes">{words.mistakes}</p>
  </section>
);
