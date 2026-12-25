import type { SpeedWords } from "./words";

/** How this page loaded, measured in the visitor's browser (AC-W6). */
export function Speed({ words }: { words: SpeedWords }) {
  return (
    <section aria-labelledby="web-speed" className="web-section">
      <div className="web-wrap web-head">
        <h2 id="web-speed" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
    </section>
  );
}
