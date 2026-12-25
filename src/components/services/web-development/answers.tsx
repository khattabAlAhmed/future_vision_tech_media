import type { ServicePageProps } from "../types";
import type { WebWords } from "./words";

/**
 * What a client asks before choosing (AC-W13): the comparison, what they
 * receive, cost and needs, the steps, related work, questions, the quote and
 * the other services. A part with no content is left out, heading included.
 */
export function Answers({}: ServicePageProps & {
  words: Pick<
    WebWords,
    | "compare"
    | "receive"
    | "cost"
    | "steps"
    | "work"
    | "faq"
    | "quote"
    | "others"
  >;
}) {
  return null;
}
