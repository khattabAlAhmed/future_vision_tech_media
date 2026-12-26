import { BoardLive } from "./gate";
import type { BoardWords } from "./words";

/** The switchboard that joins channels to systems (AC-A8). */
export const Board = ({ words }: { words: BoardWords }) => (
  <section className="aa-links" data-tone="dark" aria-labelledby="aa-links">
    <div className="web-wrap">
      <div className="web-head">
        <h2 id="aa-links" className="web-h2">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <BoardLive words={words} />
    </div>
  </section>
);
