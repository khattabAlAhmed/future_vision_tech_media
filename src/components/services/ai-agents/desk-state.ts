import {
  answerTo,
  fixedPaper,
  plans,
  type AskName,
  type PaperName,
  type Question,
} from "./showroom";

// What the visitor did at the desk (spec 0023.4, AC-A2 to AC-A4): the message
// that was asked and how far its answer has come, the papers that are away,
// and the team's tray. Pure. desk-show.ts decides when each step is taken.

/** What the line under the reply says. */
export type Said =
  | { key: "read" | "answer" | "hand" | "missing" }
  | { key: "taken" | "back"; paper: PaperName };

/** One question on its way through the papers. */
export interface Run extends Question {
  id: number;
  /** How many steps are printed on the tape, and how many lines are marked. */
  printed: number;
  inked: number;
  isDone: boolean;
}

/** A conversation in the team's tray. */
export interface Slip extends Question {
  id: number;
}

export interface Desk {
  away: readonly PaperName[];
  run: Run;
  /** What the reply on the slip answers: the last question that was done. */
  replied: Question;
  /** The oldest first. */
  tray: readonly Slip[];
  /** On a phone, the paper on top of the pile. */
  front: PaperName;
  said: Said;
}

export type DeskAction =
  | { type: "ask"; ask: AskName }
  /** The steps of a run, each taken when the lamp gets there. */
  | { type: "print" }
  | { type: "ink" }
  | { type: "show"; paper: PaperName }
  /** The rest of the run at once. */
  | { type: "land" }
  /** What a visitor does with a paper. */
  | { type: "take"; paper: PaperName }
  | { type: "back"; paper: PaperName }
  | { type: "look"; paper: PaperName }
  | { type: "reset"; ask: AskName };

/** A question with everything it leads to already there. */
const landed = (question: Question, id: number): Run => {
  const { steps, lines } = answerTo(question);
  return {
    ...question,
    id,
    printed: steps.length,
    inked: lines.length,
    isDone: true,
  };
};

/** The desk as the server sends it: the first message, answered. */
export function openDesk(ask: AskName): Desk {
  const question: Question = { ask, away: [] };
  const { paper, outcome } = answerTo(question);
  return {
    away: [],
    run: landed(question, 0),
    replied: question,
    tray: outcome === "answer" ? [] : [{ ...question, id: 0 }],
    front: paper,
    said: { key: outcome },
  };
}

function land(desk: Desk): Desk {
  const { run, tray } = desk;
  if (run.isDone) return desk;
  const question: Question = { ask: run.ask, away: run.away };
  const { paper, outcome } = answerTo(question);
  return {
    ...desk,
    run: landed(question, run.id),
    replied: question,
    tray:
      outcome === "answer" ? tray : [...tray, { ...question, id: tray.length }],
    front: paper,
    said: { key: outcome },
  };
}

export function deskReducer(desk: Desk, action: DeskAction): Desk {
  const { away, run } = desk;
  switch (action.type) {
    // A run that is not finished is left where it was: nothing piles up.
    case "ask":
      return {
        ...desk,
        run: {
          ask: action.ask,
          away,
          id: run.id + 1,
          printed: 0,
          inked: 0,
          isDone: false,
        },
        said: { key: "read" },
      };
    case "print":
      return { ...desk, run: { ...run, printed: run.printed + 1 } };
    case "ink":
      return { ...desk, run: { ...run, inked: run.inked + 1 } };
    case "show":
      return { ...desk, front: action.paper };
    case "land":
      return land(desk);
    case "take": {
      const { paper } = action;
      if (paper === fixedPaper || away.includes(paper)) return desk;
      return {
        ...land(desk),
        away: [...away, paper],
        front: paper,
        said: { key: "taken", paper },
      };
    }
    case "back": {
      const { paper } = action;
      if (!away.includes(paper)) return desk;
      return {
        ...land(desk),
        away: away.filter((name) => name !== paper),
        front: paper,
        said: { key: "back", paper },
      };
    }
    case "look":
      return { ...land(desk), front: action.paper };
    case "reset":
      return openDesk(action.ask);
  }
}

/** Whether the same message would now end in another way. */
export function canAskAgain({ away, run }: Desk): boolean {
  const { paper } = plans[run.ask];
  return run.isDone && run.away.includes(paper) !== away.includes(paper);
}
