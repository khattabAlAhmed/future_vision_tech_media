import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "./answer-section";
import type { SectionGround } from "./answers-order";
import type { ReceiveWords } from "./words";

/** What the client has in hand at the end (AC-W13). */
export function Receive({
  items,
  ground,
  words,
}: {
  items: readonly WorldStep[];
  ground: SectionGround;
  words: ReceiveWords;
}) {
  return (
    <AnswerSection labelledBy="web-receive" ground={ground}>
      <h2 id="web-receive" className="web-h2 wa-title">
        {words.title}
      </h2>
      <ul>
        {items.map((item) => (
          <li key={item.key} className="wa-pair wa-item">
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </li>
        ))}
      </ul>
    </AnswerSection>
  );
}
