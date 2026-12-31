import { RichText, type RichTextValue } from "@/components/content/rich-text";
import type { WorldServicePage } from "@/components/worlds/service-parts";

import { AnswerSection } from "../shared/answer-section";
import type { SectionGround } from "../shared/answers-order";
import type { DetailsWords } from "./words";

/** What an editor wrote at length, and the service's facts, when there are any. */
export function Details({
  body,
  specs,
  ground,
  words,
}: {
  body: RichTextValue | null;
  specs: WorldServicePage["specs"];
  ground: SectionGround;
  words: DetailsWords;
}) {
  const hasSpecs = specs.length > 0;
  const ids = [body ? "sv-overview" : null, hasSpecs ? "sv-specs" : null];
  return (
    <AnswerSection
      labelledBy={ids.filter(Boolean).join(" ")}
      ground={ground}
      className="sv-details"
    >
      {body ? (
        <div className="sv-pair">
          <h2 id="sv-overview" className="web-h2">
            {words.overview}
          </h2>
          <RichText value={body} />
        </div>
      ) : null}
      {hasSpecs ? (
        <div className="sv-pair">
          <h2 id="sv-specs" className={body ? "web-h2-small" : "web-h2"}>
            {words.specs}
          </h2>
          <dl>
            {specs.map(({ key, label, value }) => (
              <div key={key}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : null}
    </AnswerSection>
  );
}
