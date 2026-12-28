import { BandLive } from "./gate";
import type { IdentityWords } from "./words";

/** The pattern of the visitor's box, and three sentences under it. */
export const How = ({ words }: { words: IdentityWords["how"] }) => (
  <div className="bi-how" data-tone="dark">
    <BandLive />
    <ol className="web-wrap">
      {words.map((text) => (
        <li key={text}>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  </div>
);
