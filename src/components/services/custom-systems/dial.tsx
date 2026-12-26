import type { WorldStep } from "@/components/worlds/types";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import { PictureFiles } from "../shared/picture-files";
import type { StepsWords } from "../shared/words";
import { hasStuds, needleAngles, needlePlace, studPlace } from "./dial-face";
import { DialLive } from "./gate";
import { withVars } from "./parts";
import { dialPictures } from "./pictures";

/** The stages of the work, with a brass dial that shows the one you read. */
export function Dial({
  steps,
  ground,
  words,
}: {
  steps: readonly WorldStep[];
  ground: SectionGround;
  words: StepsWords;
}) {
  const angles = needleAngles(steps.length);
  const { dial, needle } = dialPictures;
  const studs = hasStuds(steps.length) ? dial.studs : [];
  return (
    <AnswerSection labelledBy="web-steps" ground={ground} className="cs-steps">
      <h2 id="web-steps" className="web-h2">
        {words.title}
      </h2>
      <DialLive>
        <div className="cs-gauge">
          <div className="cs-dial">
            <PictureFiles picture={dial} alt="" />
            {studs.slice(0, steps.length).map((stud, i) => {
              const { place, out } = studPlace(stud);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={steps[i]?.title}
                  style={withVars(out, place)}
                />
              );
            })}
            <span
              className="cs-needle"
              style={withVars({ "--a": angles[0] ?? 0 }, needlePlace)}
            >
              <PictureFiles picture={needle} alt="" />
            </span>
          </div>
        </div>
        <ol>
          {steps.map(({ key, title, text }, i) => (
            <li key={key} data-angle={angles[i]}>
              <b aria-hidden="true">{i + 1}</b>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </li>
          ))}
        </ol>
      </DialLive>
    </AnswerSection>
  );
}
