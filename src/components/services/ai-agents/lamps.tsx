import type { WorldStep } from "@/components/worlds/types";

import { PictureFiles } from "../shared/picture-files";
import type { StepsWords } from "../shared/words";
import { LampsLive } from "./gate";
import { pendantPictures } from "./pictures";

/** More lamps than this are too narrow side by side, so they go down. */
const widest = 6;

/**
 * The stages of the work under hanging lamps (AC-A11). They light up one after
 * the other on the way down the page, and the list is whole without that.
 */
export function Lamps({
  steps,
  words,
}: {
  steps: readonly WorldStep[];
  words: StepsWords;
}) {
  return (
    <section
      className="aa-steps web-section"
      data-tone="dark"
      aria-labelledby="web-steps"
    >
      <div className="web-wrap">
        <h2 id="web-steps" className="web-h2">
          {words.title}
        </h2>
      </div>
      <LampsLive count={steps.length} isDown={steps.length > widest}>
        {steps.map((step, i) => (
          <li key={step.key}>
            <div className="aa-pendant" aria-hidden="true">
              <i className="aa-flex" />
              <div className="aa-bulb">
                <PictureFiles picture={pendantPictures.off} alt="" />
                <span className="aa-on">
                  <PictureFiles picture={pendantPictures.on} alt="" />
                </span>
              </div>
            </div>
            <i className="aa-cone" aria-hidden="true" />
            <div className="aa-step">
              <b aria-hidden="true">{i + 1}</b>
              <h3>{step.title}</h3>
              {step.text ? <p>{step.text}</p> : null}
            </div>
          </li>
        ))}
      </LampsLive>
    </section>
  );
}
