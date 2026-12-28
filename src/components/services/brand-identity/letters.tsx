import { LettersLive } from "./gate";
import type { LettersWords } from "./words";

/** The name in both alphabets on one board (AC-B7). */
export const Letters = ({ words }: { words: LettersWords }) => (
  <section aria-labelledby="bi-letters" className="bi-letters web-section">
    <div className="web-wrap">
      <div className="web-head">
        <h2 id="bi-letters" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <LettersLive words={words} />
    </div>
  </section>
);
