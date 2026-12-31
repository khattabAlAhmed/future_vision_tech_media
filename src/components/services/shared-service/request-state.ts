import type { PaperWords } from "./words";

// The request (spec 0023.9, AC-I12). Pure. What the visitor writes and ticks
// lands on a sheet, and the sheet becomes the message of both buttons. It
// stays in the page: nothing here stores it or sends it.

/** One line from the dashboard, and the same without a draft's hidden marks. */
export interface RequestLine {
  key: string;
  text: string;
  plain: string;
}

/** What the visitor did, by the key of the line. */
export interface RequestState {
  written: Readonly<Record<string, string>>;
  ready: Readonly<Record<string, boolean>>;
}

export type RequestAction =
  | { type: "write"; key: string; text: string }
  | { type: "tick"; key: string; isReady: boolean };

export const emptyRequest: RequestState = { written: {}, ready: {} };

/** The most letters an answer takes. */
export const longestAnswer = 60;

export function requestReducer(
  state: RequestState,
  action: RequestAction,
): RequestState {
  const { key } = action;
  return action.type === "write"
    ? {
        ...state,
        written: {
          ...state.written,
          [key]: action.text.slice(0, longestAnswer),
        },
      }
    : { ...state, ready: { ...state.ready, [key]: action.isReady } };
}

/** What is on the sheet: only what was answered, in the page's order. */
export interface Sheet {
  answers: { key: string; name: string; text: string }[];
  ready: { key: string; text: string }[];
}

/** One line of text, whatever was pasted into the field. */
const oneLine = (text: string) => text.replace(/\s+/g, " ").trim();

export const sheetOf = (
  { written, ready }: RequestState,
  factors: readonly RequestLine[],
  needs: readonly RequestLine[],
): Sheet => ({
  answers: factors
    .map(({ key, plain }) => ({
      key,
      name: plain,
      text: oneLine(written[key] ?? ""),
    }))
    .filter(({ text }) => text),
  ready: needs
    .filter(({ key }) => ready[key])
    .map(({ key, plain }) => ({ key, text: plain })),
});

/** The sheet as text. With nothing answered it still names the service. */
export const messageOf = (
  title: string,
  { answers, ready }: Sheet,
  words: PaperWords,
): string =>
  [
    [words.title, `${words.service}: ${title}`],
    answers.map(({ name, text }) => `${name}: ${text}`),
    ready.length
      ? [`${words.ready}:`, ...ready.map(({ text }) => `- ${text}`)]
      : [],
  ]
    .filter((lines) => lines.length > 0)
    .map((lines) => lines.join("\n"))
    .join("\n\n");
