import type { ServiceLine } from "@/components/worlds/service-parts";

import { AnswerSection } from "./answer-section";
import type { SectionGround } from "./answers-order";
import type { CostWords, Note } from "./words";

function Lines({
  id,
  words,
  items,
}: {
  id: string;
  words: Note;
  items: readonly ServiceLine[];
}) {
  return (
    <div className="wa-lines">
      <div>
        <h2 id={id} className="web-h2-small">
          {words.title}
        </h2>
        <p>{words.text}</p>
      </div>
      <ul>
        {items.map((item) => (
          <li key={item.key}>{item.text}</li>
        ))}
      </ul>
    </div>
  );
}

/** What the cost depends on, and what we need from the client (AC-W13). */
export function Cost({
  factors,
  needs,
  ground,
  words,
}: {
  factors: readonly ServiceLine[];
  needs: readonly ServiceLine[];
  ground: SectionGround;
  words: CostWords;
}) {
  const parts = [
    { id: "web-cost", words: words.cost, items: factors },
    { id: "web-needs", words: words.needs, items: needs },
  ].filter(({ items }) => items.length > 0);
  return (
    <AnswerSection
      labelledBy={parts.map(({ id }) => id).join(" ")}
      ground={ground}
    >
      <div className={parts.length > 1 ? "wa-pair wa-costs" : undefined}>
        {parts.map((part) => (
          <Lines key={part.id} {...part} />
        ))}
      </div>
    </AnswerSection>
  );
}
