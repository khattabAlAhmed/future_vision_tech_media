import type { Locale } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import { RoadLive } from "./gate";
import { Iso } from "./parts";
import { shotPictures } from "./pictures";
import { shotSeconds } from "./road-state";
import type { RoadWords } from "./words";

/** One short advert, from its script to its final version (AC-V8). */
export function Road({ locale, words }: { locale: Locale; words: RoadWords }) {
  return (
    <section
      id="vp-road"
      aria-labelledby="vp-road-title"
      className="web-section wa-raised"
    >
      <div className="web-wrap">
        <div className="web-head">
          <h2 id="vp-road-title" className="web-h2">
            {words.title}
          </h2>
          <p>
            <Iso text={words.text} locale={locale} />{" "}
            <span className="vp-code">{words.hint}</span>
          </p>
        </div>
        <RoadLive locale={locale} words={words} />
        {/* All four shots with their script, for a page without code. */}
        <ol className="vp-plain">
          {words.shots.map(({ name, where, see, read }, i) => {
            const pictures = shotPictures[i];
            return (
              <li key={name}>
                {pictures ? (
                  <PictureFiles picture={pictures.final} alt="" />
                ) : null}
                <div>
                  <h3>
                    {words.shot} <bdi>{i + 1}</bdi> {name}
                  </h3>
                  <p>{where}</p>
                  <p>{see}</p>
                  <p>
                    <b>
                      <Iso text={read} locale={locale} />
                    </b>
                  </p>
                  <p>
                    <bdi>{shotSeconds[i]}</bdi> {words.seconds}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
