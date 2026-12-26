import { describe, expect, it } from "vitest";

import {
  canAskAgain,
  deskReducer,
  openDesk,
  type Desk,
  type DeskAction,
} from "./desk-state";
import { answerTo, askNames, fixedPaper, paperNames, plans } from "./showroom";

const after = (desk: Desk, ...actions: DeskAction[]) =>
  actions.reduce(deskReducer, desk);
const start = openDesk("deliver");

describe("the desk", () => {
  // covers: AC-A1 (spec 0023.4)
  it("opens with the first message answered and nothing handed over", () => {
    expect(start.run).toMatchObject({ ask: "deliver", isDone: true });
    expect(start.run.printed).toBe(answerTo(start.run).steps.length);
    expect(start.run.inked).toBe(plans.deliver.lines.length);
    expect(start.tray).toEqual([]);
    expect(start.said).toEqual({ key: "answer" });
    expect(canAskAgain(start)).toBe(false);
  });

  // covers: AC-A2
  it("starts a new message at once and leaves the last one", () => {
    const asked = after(start, { type: "ask", ask: "discount" });
    expect(asked.run).toMatchObject({ printed: 0, inked: 0, isDone: false });
    // The last reply stays on its slip until the new one is there.
    expect(asked.replied.ask).toBe("deliver");
    const other = after(
      asked,
      { type: "print" },
      { type: "ask", ask: "track" },
    );
    expect(other.run).toMatchObject({ ask: "track", printed: 0 });
    expect(other.run.id).toBe(asked.run.id + 1);
    // The one that was left never reached the team.
    expect(after(other, { type: "land" }).tray).toEqual([]);
  });

  // covers: AC-A2
  it("comes to the same end step by step and all at once", () => {
    for (const ask of askNames) {
      const { steps, lines } = answerTo({ ask, away: [] });
      const asked = after(start, { type: "ask", ask });
      const slow = after(
        asked,
        ...steps.map((): DeskAction => ({ type: "print" })),
        ...lines.map((): DeskAction => ({ type: "ink" })),
        { type: "land" },
      );
      expect(slow).toEqual(after(asked, { type: "land" }));
    }
  });

  // covers: AC-A4
  it("puts one slip on the tray for each handover, the newest last", () => {
    const desk = (["discount", "broken", "discount"] as const).reduce(
      (now, ask) =>
        after(now, { type: "ask", ask }, { type: "land" }, { type: "land" }),
      start,
    );
    expect(desk.tray.map(({ ask }) => ask)).toEqual([
      "discount",
      "broken",
      "discount",
    ]);
    expect(desk.tray.map(({ id }) => id)).toEqual([0, 1, 2]);
  });

  // covers: AC-A3
  it("passes a message to the team once its paper is away", () => {
    for (const ask of askNames) {
      const { paper } = plans[ask];
      if (paper === fixedPaper) continue;
      const answered = after(start, { type: "ask", ask }, { type: "land" });
      const taken = after(answered, { type: "take", paper });
      expect(taken.said).toEqual({ key: "taken", paper });
      // What was answered before stays as it was.
      expect(taken.replied).toEqual(answered.replied);
      expect(canAskAgain(taken)).toBe(true);
      const missed = after(taken, { type: "ask", ask }, { type: "land" });
      expect(missed.said).toEqual({ key: "missing" });
      expect(missed.tray).toHaveLength(1);
      expect(canAskAgain(missed)).toBe(false);
      const back = after(missed, { type: "back", paper });
      expect(back.away).toEqual([]);
      expect(canAskAgain(back)).toBe(true);
      const again = after(back, { type: "ask", ask }, { type: "land" });
      expect(again.said).toEqual({ key: "answer" });
      expect(again.tray).toHaveLength(1);
    }
  });

  // covers: AC-A3
  it("never gives up the fixed instructions, and takes a paper once", () => {
    expect(after(start, { type: "take", paper: fixedPaper })).toBe(start);
    const taken = after(start, { type: "take", paper: "orders" });
    expect(after(taken, { type: "take", paper: "orders" })).toBe(taken);
    expect(after(start, { type: "back", paper: "orders" })).toBe(start);
  });

  // covers: AC-A3
  it("can be cleared but for the instructions, and still knows what to do", () => {
    const empty = after(
      start,
      ...paperNames.map((paper): DeskAction => ({ type: "take", paper })),
    );
    expect(empty.away).toHaveLength(5);
    for (const ask of askNames) {
      const done = after(empty, { type: "ask", ask }, { type: "land" });
      expect(done.said.key).toBe(
        plans[ask].paper === fixedPaper ? "hand" : "missing",
      );
      expect(done.tray).toHaveLength(1);
    }
  });

  // covers: AC-A3
  it("answers the papers it was asked with, when one is taken midway", () => {
    const asked = after(start, { type: "ask", ask: "warranty" });
    const taken = after(asked, { type: "take", paper: "warranty" });
    expect(taken.run).toMatchObject({ isDone: true, away: [] });
    expect(taken.away).toEqual(["warranty"]);
    expect(taken.front).toBe("warranty");
  });

  // covers: AC-A6
  it("starts again as it was", () => {
    const used = after(
      start,
      { type: "take", paper: "delivery" },
      { type: "ask", ask: "broken" },
      { type: "land" },
      { type: "look", paper: "branches" },
    );
    expect(used.front).toBe("branches");
    expect(after(used, { type: "reset", ask: "deliver" })).toEqual(start);
  });
});
