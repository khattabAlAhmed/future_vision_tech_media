import { Button } from "@/components/ui/button";
import type { WorldContact } from "@/components/worlds/types";
import { mailtoHref, whatsappHref } from "@/lib/contact";

import { AnswerSection } from "./answer-section";
import { contactWays, type SectionGround } from "./answers-order";
import type { QuoteWords } from "./words";

/** WhatsApp first and email second, the service named in both (AC-W13). */
export function Quote({
  contact,
  message,
  ground,
  words,
}: {
  contact: WorldContact;
  /** The text the visitor's message starts with. It names the service. */
  message: string;
  ground: SectionGround;
  words: QuoteWords;
}) {
  const { whatsapp, email } = contactWays(contact);
  return (
    <AnswerSection id="quote" labelledBy="web-quote" ground={ground}>
      <div className="wa-pair wa-quote">
        <h2 id="web-quote" className="wa-quote-title">
          {words.title}
        </h2>
        <div>
          <p>{words.text}</p>
          <div className="wa-ways">
            {whatsapp ? (
              <Button
                href={whatsappHref(whatsapp, message)}
                external
                size="lg"
                className="wa-way wa-way-first"
              >
                {words.whatsapp}
              </Button>
            ) : null}
            {email ? (
              <Button
                href={mailtoHref(email, message)}
                variant="secondary"
                size="lg"
                className="wa-way"
              >
                {words.email}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </AnswerSection>
  );
}
