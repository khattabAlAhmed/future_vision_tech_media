import type { AppsWords } from "./words";

/** What happened on the stage, in three sentences: on, off, and on again. */
export const How = ({ words }: { words: AppsWords["how"] }) => (
  <ol className="ma-how">
    {words.map((text) => (
      <li key={text}>{text}</li>
    ))}
  </ol>
);
