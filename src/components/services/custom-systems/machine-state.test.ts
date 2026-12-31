import { describe, expect, it } from "vitest";

import {
  bayOrder,
  entriesIn,
  fieldNames,
  firstParts,
  isClosed,
  machineReducer,
  openMachine,
  partNames,
  roles,
  type Machine,
  type MachineAction,
  type PartName,
} from "./machine-state";

const run = (machine: Machine, ...actions: MachineAction[]) =>
  actions.reduce(machineReducer, machine);
const enter: MachineAction = { type: "enter", travels: true };
const land: MachineAction = { type: "land" };

/** Every combination of the seven parts, in their order. */
const combinations = Array.from({ length: 2 ** partNames.length }, (_, bits) =>
  partNames.filter((_, i) => bits & (1 << i)),
);
const withParts = (parts: readonly PartName[]): Machine => ({
  ...openMachine(),
  parts,
});

/** Numbers that look random and are the same on every run. */
function dice(seed: number): (sides: number) => number {
  let at = seed;
  return (sides) => {
    at = (at * 48271) % 2147483647;
    return at % sides;
  };
}

function anyAction(roll: (sides: number) => number): MachineAction {
  const part = partNames[roll(partNames.length)] ?? "book";
  const all: MachineAction[] = [
    { type: "field", field: fieldNames[roll(fieldNames.length)] ?? "clinic" },
    { type: "add", part },
    { type: "remove", part },
    { type: "role", role: roles[roll(roles.length)] ?? 0 },
    { type: "enter", travels: roll(2) === 0 },
    { type: "arrive", part },
    land,
    { type: "tick", row: roll(5), on: roll(2) === 0 },
    { type: "print" },
    { type: "fold" },
  ];
  return all[roll(all.length)] ?? land;
}

describe("the machine", () => {
  // covers: AC-C1 (spec 0023.5)
  it("opens as a clinic with three parts, and has a bay for each part", () => {
    expect(openMachine()).toMatchObject({
      field: "clinic",
      parts: firstParts,
      role: 0,
      entries: 0,
    });
    expect(firstParts).toHaveLength(3);
    expect(bayOrder.toSorted()).toEqual(partNames.toSorted());
  });

  // covers: AC-C2
  it("adds and removes a part one time, and keeps the order", () => {
    const more = run(
      openMachine(),
      { type: "add", part: "money" },
      { type: "add", part: "stock" },
      { type: "add", part: "money" },
    );
    expect(more.parts).toEqual(["book", "people", "stock", "money", "report"]);
    expect(more.said).toEqual({ name: "add", parts: ["stock"] });
    const less = run(more, { type: "remove", part: "book" });
    expect(less.parts).toEqual(["people", "stock", "money", "report"]);
    expect(less.said).toEqual({ name: "remove", parts: ["book"] });
  });

  // covers: AC-C2
  it("keeps the parts and the key when the field changes", () => {
    const before = run(
      openMachine(),
      { type: "add", part: "tasks" },
      { type: "role", role: 2 },
      { type: "tick", row: 0, on: true },
      { type: "enter", travels: false },
    );
    const after = run(before, { type: "field", field: "store" });
    expect(after).toMatchObject({
      field: "store",
      parts: before.parts,
      role: 2,
      entries: 0,
      ticks: [],
    });
  });

  // covers: AC-C6
  it("starts again on a new view of the page", () => {
    const used = run(openMachine(), enter, { type: "role", role: 1 });
    expect(run(used, { type: "reset" })).toEqual(openMachine());
  });
});

describe("an entry", () => {
  // covers: AC-C3
  it("reaches exactly the parts that are there, once each and in order", () => {
    for (const parts of combinations) {
      const sent = run(withParts(parts), enter);
      expect(sent.waiting).toEqual(parts);
      if (parts.length === 0) {
        expect(sent).toMatchObject({ entries: 0, said: { name: "none" } });
        continue;
      }
      let now = sent;
      for (const [i, part] of parts.entries()) {
        expect(entriesIn(now, part)).toBe(0);
        now = run(now, { type: "arrive", part });
        expect(entriesIn(now, part)).toBe(1);
        expect(now.waiting).toEqual(parts.slice(i + 1));
        // The same part takes the same entry one time only.
        expect(run(now, { type: "arrive", part })).toEqual(now);
      }
      expect(now.said.name).toBe("event");
    }
  });

  // covers: AC-C3
  it("ends the same when it travels, when it lands at once, and at once", () => {
    for (const parts of combinations) {
      const start = withParts(parts);
      const arrived = parts.reduce<Machine>(
        (machine, part) => run(machine, { type: "arrive", part }),
        run(start, enter),
      );
      expect(run(start, enter, land)).toEqual(arrived);
      expect(run(start, { type: "enter", travels: false })).toEqual(arrived);
    }
  });

  // covers: AC-C3
  it("is told with the parts it changed", () => {
    const parts: PartName[] = ["book", "stock", "report"];
    const inShop = run(
      withParts(parts),
      { type: "field", field: "store" },
      { type: "enter", travels: false },
    );
    expect(inShop.said).toEqual({ name: "event", parts });
    // A booking takes nothing from the shelves of a clinic.
    const inClinic = run(withParts(parts), { type: "enter", travels: false });
    expect(inClinic.said).toEqual({ name: "event", parts: ["book", "report"] });
    const stockOnly = run(withParts(["stock"]), enter, land);
    expect(stockOnly.said).toEqual({ name: "event", parts: ["stock"] });
  });

  // covers: AC-C3, AC-C4
  it("counts one for each press, whatever else happens", () => {
    const roll = dice(2027);
    let machine = openMachine();
    let presses = 0;
    for (let i = 0; i < 4000; i++) {
      const action = anyAction(roll);
      if (action.type === "field") presses = 0;
      if (action.type === "enter" && machine.parts.length > 0) presses += 1;
      machine = run(machine, action);
      expect(machine.entries).toBe(presses);
      for (const part of machine.waiting) expect(machine.parts).toContain(part);
      for (const part of partNames) {
        const shown = entriesIn(machine, part);
        expect(shown).toBeGreaterThanOrEqual(0);
        expect(presses - shown).toBeLessThanOrEqual(1);
        expect(entriesIn(run(machine, land), part)).toBe(presses);
      }
      expect(new Set(machine.ticks).size).toBe(machine.ticks.length);
    }
    // Thousands of checks: a busy computer needs more than the usual 5 seconds.
  }, 30_000);
});

describe("the key", () => {
  // covers: AC-C4
  it("shows each role its own parts and no other", () => {
    const closedTo = (role: Machine["role"]) =>
      partNames.filter((part) =>
        isClosed({ ...withParts(partNames), role }, part),
      );
    expect(closedTo(0)).toEqual([]);
    expect(closedTo(1)).toEqual(["money", "report"]);
    expect(closedTo(2)).toEqual(["book", "people", "stock", "tasks", "alerts"]);
  });

  // covers: AC-C4
  it("closes no empty bay, and an entry still reaches a closed part", () => {
    const second = run(openMachine(), { type: "role", role: 1 });
    expect(isClosed(second, "report")).toBe(true);
    expect(isClosed(second, "money")).toBe(false);
    expect(entriesIn(run(second, enter, land), "report")).toBe(1);
  });
});
