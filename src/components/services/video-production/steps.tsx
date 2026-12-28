import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import { PictureFiles } from "../shared/picture-files";
import type { StepsWords } from "../shared/words";
import { StepsLive } from "./gate";
import { background, percent, withVars } from "./parts";
import { gatePictures } from "./pictures";

const { gate, strip } = gatePictures;
/** The strip fills the width between the wheels. In shares of the gate. */
const across = gate.film.right - gate.film.left;
const frameHeight = (across * strip.webp.height) / strip.webp.width;
/** The first frame stands in the middle of the opening. */
const firstTop =
  ((gate.window[1] + gate.window[3]) / 2) *
    (gate.webp.height / gate.webp.width) -
  ((strip.frame[1] + strip.frame[3]) / 2) * frameHeight;

/** Frames before the first stage and after the last, so none is missing. */
const spare = 2;

/** The stages of production, and the film gate that shows the one you read. */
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
      <h2 id="web-steps" className="web-h2 vp-stages-title">
        {words.title}
      </h2>
      <StepsLive steps={steps}>
        <div
          className="vp-gate"
          aria-hidden="true"
          style={withVars(
            {
              "--vp-strip": background(strip),
              "--vp-pitch": `${percent(frameHeight)}cqw`,
            },
            { aspectRatio: `${gate.webp.width} / ${gate.webp.height}` },
          )}
        >
          <div
            style={{
              left: `${percent(gate.film.left)}%`,
              width: `${percent(across)}%`,
            }}
          >
            <ol
              style={{
                top: `${percent((firstTop * gate.webp.width) / gate.webp.height)}%`,
              }}
            >
              {Array.from({ length: steps.length + spare * 2 }, (_, i) => {
                const place = i - spare;
                return (
                  <li key={place} style={withVars({ "--vp-n": place })}>
                    {steps[place] ? <b>{place + 1}</b> : null}
                  </li>
                );
              })}
            </ol>
          </div>
          <PictureFiles picture={gate} alt="" />
        </div>
      </StepsLive>
    </AnswerSection>
  );
}
