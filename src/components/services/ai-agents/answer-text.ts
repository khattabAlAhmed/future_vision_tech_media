import type { Said } from "./desk-state";
import {
  answerTo,
  isHanded,
  plans,
  type Answer,
  type AskName,
  type Question,
  type Step,
} from "./showroom";
import type { ExampleWords, PassWords } from "./words";

// The example's facts (showroom.ts) as sentences in the visitor's language.

/** What the customer reads. */
export function replyText(
  { ask, outcome }: Answer,
  { asks, missing }: ExampleWords,
): string {
  if (outcome !== "missing") return asks[ask].reply;
  return ask === "track" ? missing.noOrders : missing.reply;
}

/** To whom the conversation goes and with what summary, or null. */
export function passOf(
  { ask, outcome }: Answer,
  { asks, passes, missing }: ExampleWords,
): PassWords | null {
  if (outcome === "missing")
    return {
      to: missing.to,
      summary: missing.summary.replace("{gist}", asks[ask].gist),
    };
  return isHanded(ask) ? passes[ask] : null;
}

/** One cell of the tape: what was done, and with what. */
export function stepText(
  step: Step,
  answer: Answer,
  words: ExampleWords,
): { name: string; detail: string | null } {
  const { sheets, asks, did } = words;
  const detail = () => {
    switch (step.did) {
      case "read":
        return asks[answer.ask].gist;
      case "look":
        return sheets[step.paper].name;
      case "found":
      case "rule":
        return sheets[step.paper].lines[step.line] ?? null;
      case "hand":
        return passOf(answer, words)?.to ?? null;
      default:
        return null;
    }
  };
  return { name: did[step.did], detail: detail() };
}

/** The line under the reply. */
export function sayText(
  said: Said,
  question: Question,
  words: ExampleWords,
): string {
  const paper = "paper" in said ? said.paper : plans[question.ask].paper;
  const to = passOf(answerTo(question), words)?.to ?? words.missing.to;
  return words.say[said.key]
    .replace("{file}", words.sheets[paper].name)
    .replace("{to}", to);
}

/** Every reply there is, so the slip keeps room for the longest. */
export const allReplies = (
  { asks, missing }: ExampleWords,
  names: readonly AskName[],
): string[] => [
  ...names.map((name) => asks[name].reply),
  missing.noOrders,
  missing.reply,
];
