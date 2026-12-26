import { Answers } from "../shared/answers";
import type { ServicePageProps } from "../types";
import { Board } from "./board";
import { Conversations } from "./conversations";
import { Desk } from "./desk";
import { PageShell } from "./gate";
import { Lamps } from "./lamps";
import { Limits } from "./limits";
import { agentWords } from "./words";

/** The AI agents page (spec 0023.4): the sections, in order. */
export function AiAgentsPage(props: ServicePageProps) {
  const { service, locale } = props;
  const words = agentWords[locale];
  return (
    <PageShell>
      <Desk {...props} words={words.desk} />
      <div className="aa-how">
        <ol>
          {words.how.map((text) => (
            <li key={text}>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      </div>
      <Board words={words.board} />
      <Limits words={words.limits} />
      <Conversations words={words.conversations} />
      <Answers
        {...props}
        words={words.answers}
        steps={() => (
          <Lamps steps={service.process} words={words.answers.steps} />
        )}
        before="raised"
      />
    </PageShell>
  );
}
