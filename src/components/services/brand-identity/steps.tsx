import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import { PictureFiles } from "../shared/picture-files";
import type { StepsWords } from "../shared/words";
import type { WorldStep } from "@/components/worlds/types";
import type { Locale } from "@/lib/i18n/editions";

import { fanPanes, hasOwnPane } from "./fan";
import { StepsLive } from "./gate";
import { fanPictures } from "./pictures";

/** The stages of the work beside a window that lights pane by pane (AC-B10). */
export function Steps({
  steps,
  locale,
  ground,
  words,
}: {
  steps: readonly WorldStep[];
  locale: Locale;
  ground: SectionGround;
  words: StepsWords;
}) {
  const panes = fanPanes(locale);
  return (
    <AnswerSection labelledBy="web-steps" ground={ground} className="bi-steps">
      <h2 id="web-steps" className="web-h2">
        {words.title}
      </h2>
      <StepsLive
        count={steps.length}
        window={
          <>
            <PictureFiles picture={fanPictures.off} alt="" />
            {panes.map(({ picture }) => (
              <span key={picture.webp.src} className="bi-lamp" data-lit>
                <PictureFiles picture={picture} alt="" />
              </span>
            ))}
          </>
        }
        panes={
          hasOwnPane(steps.length)
            ? steps.map(({ key, title }, i) => ({
                key,
                title,
                center: panes[i]?.center ?? [0.5, 0.5],
              }))
            : []
        }
      >
        {steps.map((step, i) => (
          <li key={step.key}>
            <b aria-hidden="true">{i + 1}</b>
            <div>
              <h3>{step.title}</h3>
              {step.text ? <p>{step.text}</p> : null}
            </div>
          </li>
        ))}
      </StepsLive>
    </AnswerSection>
  );
}
