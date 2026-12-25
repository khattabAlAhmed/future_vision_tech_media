import { RichText } from "@/components/content/rich-text";
import type { WorldServicePage } from "@/components/worlds/service-parts";

import { AnswerSection } from "./answer-section";
import type { SectionGround } from "./answers-order";
import type { FaqWords } from "./words";

/**
 * The questions, the first one open (AC-W13). The browser's own <details>, as
 * in the site's `Disclosure`: no code, and every answer is in the HTML.
 */
export function Questions({
  items,
  ground,
  words,
}: {
  items: WorldServicePage["faq"];
  ground: SectionGround;
  words: FaqWords;
}) {
  return (
    <AnswerSection labelledBy="web-faq" ground={ground}>
      <div className="wa-faq">
        <h2 id="web-faq" className="web-h2">
          {words.title}
        </h2>
        <div>
          {items.map((item, position) => (
            <details key={item.id} open={position === 0}>
              <summary>
                <span>{item.question}</span>
              </summary>
              <RichText value={item.answer} />
            </details>
          ))}
        </div>
      </div>
    </AnswerSection>
  );
}
