import type { Market } from "@/lib/i18n/editions";

// The invented showroom on the AI agents page (spec 0023.4), as facts: its
// papers, the messages of its customers, and where each answer is written.
// Pure. The words are in words.ts and what was asked is in desk-state.ts.

/** In the order they lie on the desk, three in a row. */
export const paperNames = [
  "delivery",
  "returns",
  "warranty",
  "branches",
  "rules",
  "orders",
] as const;
export type PaperName = (typeof paperNames)[number];

/** The assistant's own instructions. They are screwed to the desk. */
export const fixedPaper = "rules" satisfies PaperName;
/** A system the assistant reads, and not a paper someone wrote. */
export const livePaper = "orders" satisfies PaperName;

export const askNames = [
  "deliver",
  "return",
  "warranty",
  "track",
  "discount",
  "broken",
] as const;
export type AskName = (typeof askNames)[number];

/** Written in Gulf Arabic. The others are in Yemeni Arabic. */
const gulfAsks = ["return", "track", "broken"] as const;

/** The two that a person decides, whatever the papers say. */
export const handedAsks = ["discount", "broken"] as const;
export type HandedAsk = (typeof handedAsks)[number];

export const isHanded = (ask: AskName): ask is HandedAsk =>
  handedAsks.some((name) => name === ask);

interface Plan {
  /** The one paper that holds the answer, and its lines there, from 0. */
  paper: PaperName;
  lines: readonly number[];
  /** The paper the assistant looks at before it. */
  before: PaperName;
}

export const plans: Readonly<Record<AskName, Plan>> = {
  deliver: { paper: "delivery", lines: [1, 2], before: "branches" },
  return: { paper: "returns", lines: [0, 2], before: "warranty" },
  warranty: { paper: "warranty", lines: [0, 2], before: "returns" },
  track: { paper: "orders", lines: [0], before: "delivery" },
  discount: { paper: "rules", lines: [0], before: "returns" },
  broken: { paper: "rules", lines: [1], before: "warranty" },
};

/** The messages in the order of a market: its own dialect comes first. */
export const asksFor = (
  market: Market,
): readonly [first: AskName, ...others: AskName[]] =>
  market === "ye"
    ? askNames
    : [
        ...gulfAsks,
        ...askNames.filter((name) => !gulfAsks.some((gulf) => gulf === name)),
      ];

/** One thing the assistant did, as it is printed on the tape. */
export type Step =
  | { did: "read" | "none" | "reply" | "hand" }
  | { did: "look"; paper: PaperName }
  | { did: "found" | "rule"; paper: PaperName; line: number };

/** A message, and the papers that were away when it was sent. */
export interface Question {
  ask: AskName;
  away: readonly PaperName[];
}

export interface Answer extends Question {
  /** The paper that would hold the answer, on the desk or not. */
  paper: PaperName;
  /** Answered, passed on by the rules, or passed on without an answer. */
  outcome: "answer" | "hand" | "missing";
  /** The papers the lamp visits, in order. */
  looks: readonly PaperName[];
  /** The lines that hold the answer. None when its paper is away. */
  lines: readonly number[];
  steps: readonly Step[];
}

/** What the assistant does with a message, given the papers it can see. */
export function answerTo({ ask, away }: Question): Answer {
  const { paper, lines, before } = plans[ask];
  const isMissing = away.includes(paper);
  const others = paperNames.filter(
    (name) => name !== paper && name !== fixedPaper && !away.includes(name),
  );
  const first = others.includes(before) ? before : others[0];
  const second = isMissing
    ? (others.find((name) => name !== first) ?? fixedPaper)
    : paper;
  const looks = first ? [first, second] : [second];
  const outcome = isMissing ? "missing" : isHanded(ask) ? "hand" : "answer";
  const found = isMissing ? [] : lines;
  const didFind = outcome === "hand" ? "rule" : "found";
  return {
    ask,
    away,
    paper,
    outcome,
    looks,
    lines: found,
    steps: [
      { did: "read" },
      ...looks.map((name): Step => ({ did: "look", paper: name })),
      ...(isMissing
        ? [{ did: "none" } as const]
        : found.map((line): Step => ({ did: didFind, paper, line }))),
      { did: outcome === "answer" ? "reply" : "hand" },
    ],
  };
}
