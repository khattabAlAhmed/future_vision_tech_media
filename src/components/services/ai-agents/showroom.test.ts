import { describe, expect, it } from "vitest";

import { passOf, replyText, sayText, stepText } from "./answer-text";
import {
  answerTo,
  askNames,
  asksFor,
  fixedPaper,
  handedAsks,
  isHanded,
  paperNames,
  plans,
  type PaperName,
} from "./showroom";
import { agentWords } from "./words";

// Each message against each set of papers a visitor can leave on the desk.

const loose = paperNames.filter((name) => name !== fixedPaper);
const sets: PaperName[][] = Array.from({ length: 2 ** loose.length }, (_, i) =>
  loose.filter((_name, place) => i & (1 << place)),
);
const answers = askNames.flatMap((ask) =>
  sets.map((away) => answerTo({ ask, away })),
);
const languages = [agentWords.ar, agentWords.en].map(
  ({ desk }) => desk.example,
);

describe("the answer to a message", () => {
  // covers: AC-A3 (spec 0023.4)
  it("never comes from a paper that is away", () => {
    expect(answers).toHaveLength(6 * 32);
    for (const answer of answers) {
      const { away, paper, looks, lines, steps, outcome } = answer;
      const touched = steps.flatMap((step) =>
        "paper" in step ? [step.paper] : [],
      );
      expect(
        [...looks, ...touched].filter((name) => away.includes(name)),
      ).toEqual([]);
      expect(outcome === "missing").toBe(away.includes(paper));
      if (outcome !== "missing") continue;
      expect(lines).toEqual([]);
      expect(steps.at(-1)).toEqual({ did: "hand" });
      for (const words of languages) {
        expect(replyText(answer, words)).not.toBe(words.asks[answer.ask].reply);
        expect(passOf(answer, words)?.to).toBe(words.missing.to);
      }
    }
  });

  // covers: AC-A2
  it("marks lines that its paper has, and looks at that paper last", () => {
    for (const { paper, lines, looks, outcome } of answers) {
      if (outcome === "missing") continue;
      expect(lines.length).toBeGreaterThan(0);
      expect(looks.at(-1)).toBe(paper);
      for (const { sheets } of languages)
        for (const line of lines)
          expect(sheets[paper].lines[line]).toBeTruthy();
    }
  });

  // covers: AC-A2
  it("visits one or two papers, and no paper twice", () => {
    for (const { looks } of answers) {
      expect(looks.length).toBeGreaterThan(0);
      expect(looks.length).toBeLessThanOrEqual(2);
      expect(new Set(looks).size).toBe(looks.length);
    }
  });

  // covers: AC-A2, AC-A4
  it("never takes more than six steps, which is what the tape has room for", () => {
    // desk.css gives each step a sixth of the tape.
    expect(Math.max(...answers.map(({ steps }) => steps.length))).toBe(6);
  });

  it("has a sentence for each of its steps, with nothing left to fill", () => {
    for (const answer of answers)
      for (const words of languages) {
        const texts = [
          replyText(answer, words),
          sayText({ key: answer.outcome }, answer, words),
          passOf(answer, words)?.summary ?? "",
          ...answer.steps.flatMap((step) => {
            const { name, detail } = stepText(step, answer, words);
            if (["look", "found", "rule", "hand", "read"].includes(step.did))
              expect(detail).toBeTruthy();
            return [name, detail ?? ""];
          }),
        ];
        expect(texts.join(" ")).not.toMatch(/[{}]|undefined/);
      }
  });
});

describe("a message for a person", () => {
  // covers: AC-A4
  it("goes to its own team with a summary, whatever is on the desk", () => {
    const { ar, en } = {
      ar: agentWords.ar.desk.example,
      en: agentWords.en.desk.example,
    };
    expect(handedAsks.map((ask) => ar.passes[ask].to)).toEqual([
      "فريق المبيعات",
      "خدمة العملاء",
    ]);
    expect(handedAsks.map((ask) => en.passes[ask].to)).toEqual([
      "the sales team",
      "customer service",
    ]);
    for (const answer of answers.filter(({ ask }) => isHanded(ask))) {
      expect(answer.outcome).toBe("hand");
      for (const words of languages) {
        const pass = passOf(answer, words);
        expect(pass?.summary).toBeTruthy();
        const say = sayText({ key: "hand" }, answer, words);
        expect(say).toContain(pass?.to);
      }
    }
  });

  // covers: AC-A4
  it("gets no promise: no figure, no price and no date", () => {
    for (const words of languages)
      for (const text of [
        ...handedAsks.map((ask) => words.asks[ask].reply),
        words.missing.reply,
        words.missing.noOrders,
      ])
        expect(text).not.toMatch(/[\d٠-٩%٪$]|نضمن|نعدكم|guarantee|promise/i);
  });

  it("is only one of the two that the instructions name", () => {
    expect(askNames.filter(isHanded)).toEqual([...handedAsks]);
    for (const ask of handedAsks) expect(plans[ask].paper).toBe(fixedPaper);
  });
});

describe("the order of the messages", () => {
  // covers: AC-A7
  it("holds the same six on both markets, each with its own dialect first", () => {
    const { asks } = agentWords.en.desk.example;
    const dialects = (market: "ye" | "sa") =>
      asksFor(market).map((ask) =>
        asks[ask].tongue.includes("Gulf") ? "sa" : "ye",
      );
    for (const market of ["ye", "sa"] as const)
      expect(asksFor(market).toSorted()).toEqual([...askNames].toSorted());
    expect(dialects("ye")[0]).toBe("ye");
    expect(dialects("sa")).toEqual(["sa", "sa", "sa", "ye", "ye", "ye"]);
  });
});
