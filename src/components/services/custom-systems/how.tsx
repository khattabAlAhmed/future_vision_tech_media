import { Tube } from "./parts";
import type { SystemWords } from "./words";

/** Three sentences on one brass rail that goes through all of them. */
export const How = ({ words }: { words: SystemWords["how"] }) => (
  <div className="cs-how" data-tone="dark">
    <Tube kind="wide" path="M0 74H33.33V26H66.66V74H100" />
    <Tube kind="tall" path="M50 0V100" />
    <ol>
      {words.map((text) => (
        <li key={text}>
          <p>{text}</p>
        </li>
      ))}
    </ol>
  </div>
);
