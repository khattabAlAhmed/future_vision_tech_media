import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { StepsWords } from "../shared/words";
import { StepsLive } from "./gate";

/** The stages of each month, beside the house cut open (AC-H13). */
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
      <h2 id="web-steps" className="web-h2 sm-steps-title">
        {words.title}
      </h2>
      <StepsLive steps={steps} />
    </AnswerSection>
  );
}
