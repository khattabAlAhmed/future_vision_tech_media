import { RenderedArt } from "@/components/brand/art/rendered-art";
import { stageFor } from "@/components/brand/diagrams/process-art";
import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import { StepsLive } from "./gate";
import type { StepsWords } from "../shared/words";

const sizes =
  "(min-width: 88rem) 41rem, (min-width: 56.25rem) 48vw, calc(100vw - 2rem)";

/**
 * The stages of the work beside the site's process pictures (AC-W13): one
 * object being made. More than six steps share a picture where they must.
 */
export function Steps({
  steps,
  ground,
  words,
}: {
  steps: readonly WorldStep[];
  ground: SectionGround;
  words: StepsWords;
}) {
  const stages = steps.map((_, i) => stageFor(i + 1, steps.length));
  const pictures = [...new Set(stages)];
  return (
    <AnswerSection labelledBy="web-steps" ground={ground}>
      <h2 id="web-steps" className="web-h2 wa-title">
        {words.title}
      </h2>
      <StepsLive
        steps={steps}
        pictureOf={stages.map((stage) => pictures.indexOf(stage))}
        pictures={pictures.map((stage) => (
          <RenderedArt
            key={stage}
            piece={`built-process-${stage}`}
            sizes={sizes}
          />
        ))}
      />
    </AnswerSection>
  );
}
