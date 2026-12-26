import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { StepsWords } from "../shared/words";

/** The stages of the work, each beside its number (spec 0023.3, AC-M10). */
export function Steps({
  steps,
  ground,
  words,
}: {
  steps: readonly WorldStep[];
  ground: SectionGround;
  words: StepsWords;
}) {
  return (
    <AnswerSection labelledBy="web-steps" ground={ground}>
      <div className="ma-steps">
        <h2 id="web-steps" className="web-h2">
          {words.title}
        </h2>
        <ol>
          {steps.map(({ key, title, text }) => (
            <li key={key}>
              <h3>{title}</h3>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </AnswerSection>
  );
}
