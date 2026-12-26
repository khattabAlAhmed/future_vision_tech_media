import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { StepsWords } from "../shared/words";
import { RouteStepsLive } from "./gate";
import { Piece } from "./parts";
import { pieces } from "./pictures";

/** More steps than this are too narrow side by side, so they go down. */
const widest = 6;

/**
 * The stages of the work, with a parcel that travels along their rail
 * (AC-S9). The list is whole without it.
 */
export function RouteSteps({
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
      <h2 id="web-steps" className="web-h2 wa-title">
        {words.title}
      </h2>
      <RouteStepsLive
        isDown={steps.length > widest}
        rider={<Piece piece={pieces.parcel} when="later" />}
      >
        {steps.map((step) => (
          <li key={step.key}>
            <h3>{step.title}</h3>
            {step.text ? <p>{step.text}</p> : null}
          </li>
        ))}
      </RouteStepsLive>
    </AnswerSection>
  );
}
