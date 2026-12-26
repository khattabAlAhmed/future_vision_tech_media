import { samples } from "./samples";

// The machine as one state (spec 0023.5, AC-C2 to AC-C5). Pure: React draws
// what is here, and run-engine.ts only shows how it came about.

export const fieldNames = ["clinic", "charity", "store", "events"] as const;
export type FieldName = (typeof fieldNames)[number];

/** In the order of the list, which is also the way an entry travels. */
export const partNames = [
  "book",
  "people",
  "stock",
  "money",
  "tasks",
  "alerts",
  "report",
] as const;
export type PartName = (typeof partNames)[number];

/** Whose bay is whose, row by row. The last one is the long bay. */
export const bayOrder = [
  "book",
  "people",
  "stock",
  "report",
  "tasks",
  "money",
  "alerts",
] as const satisfies readonly PartName[];

/** What stands in the machine when the page opens. */
export const firstParts: readonly PartName[] = ["book", "people", "report"];

export const roles = [0, 1, 2] as const;
export type Role = (typeof roles)[number];

const everything: ReadonlySet<PartName> = new Set(partNames);
const seen: Readonly<Record<Role, ReadonlySet<PartName>>> = {
  0: everything,
  1: new Set<PartName>(["book", "people", "stock", "tasks", "alerts"]),
  2: new Set<PartName>(["money", "report"]),
};

export type SayName =
  | "start"
  | "add"
  | "remove"
  | "field"
  | "event"
  | "none"
  | "role"
  | "boss"
  | "paper";

/** What the line under the machine tells, and about which parts. */
export interface Said {
  name: SayName;
  parts?: readonly PartName[];
}

export interface Machine {
  /** Nothing was touched yet. */
  isFresh: boolean;
  field: FieldName;
  /** What stands in the bays, in the order of `partNames`. */
  parts: readonly PartName[];
  role: Role;
  /** How many times something was entered in this field. */
  entries: number;
  /** The parts that the last entry is still on its way to. */
  waiting: readonly PartName[];
  /** The ticked tasks, by their place among all tasks. */
  ticks: readonly number[];
  isPaperOut: boolean;
  said: Said;
}

export type MachineAction =
  | { type: "field"; field: FieldName }
  | { type: "add" | "remove"; part: PartName }
  | { type: "role"; role: Role }
  /** With `travels` each part takes the entry when it gets there. */
  | { type: "enter"; travels: boolean }
  | { type: "arrive"; part: PartName }
  /** What is on its way arrives everywhere at once. */
  | { type: "land" }
  | { type: "tick"; row: number; on: boolean }
  | { type: "print" }
  | { type: "fold" }
  | { type: "reset" };

export const openMachine = (): Machine => ({
  isFresh: true,
  field: "clinic",
  parts: firstParts,
  role: 0,
  entries: 0,
  waiting: [],
  ticks: [],
  isPaperOut: false,
  said: { name: "start" },
});

/** A part is closed when it is there and the role may not see it. */
export const isClosed = ({ parts, role }: Machine, part: PartName) =>
  parts.includes(part) && !seen[role].has(part);

/** How many entries a part shows: one less while the last is on its way. */
export const entriesIn = ({ entries, waiting }: Machine, part: PartName) =>
  entries - (waiting.includes(part) ? 1 : 0);

/**
 * The parts an entry changed. Stock that this kind of entry does not use is
 * passed on the way and not named, unless there is nothing else to name.
 */
function reached({ field, parts }: Machine): Said {
  const changed = parts.filter(
    (part) => part !== "stock" || samples[field].uses > 0,
  );
  return { name: "event", parts: changed.length > 0 ? changed : parts };
}

const landed = (machine: Machine): Machine =>
  machine.waiting.length === 0
    ? machine
    : { ...machine, waiting: [], said: reached(machine) };

const withParts = (
  machine: Machine,
  name: "add" | "remove",
  part: PartName,
): Machine =>
  machine.parts.includes(part) === (name === "add")
    ? machine
    : {
        ...machine,
        parts: partNames.filter((one) =>
          one === part ? name === "add" : machine.parts.includes(one),
        ),
        said: { name, parts: [part] },
      };

function enter(machine: Machine, travels: boolean): Machine {
  const { parts, entries } = machine;
  if (parts.length === 0) return { ...machine, said: { name: "none" } };
  return {
    ...machine,
    entries: entries + 1,
    waiting: travels ? parts : [],
    said: travels ? machine.said : reached(machine),
  };
}

function arrive(machine: Machine, part: PartName): Machine {
  if (!machine.waiting.includes(part)) return machine;
  const waiting = machine.waiting.filter((one) => one !== part);
  return {
    ...machine,
    waiting,
    said: waiting.length > 0 ? machine.said : reached(machine),
  };
}

export function machineReducer(from: Machine, action: MachineAction): Machine {
  const machine = from.isFresh ? { ...from, isFresh: false } : from;
  switch (action.type) {
    case "field":
      return {
        ...landed(machine),
        field: action.field,
        entries: 0,
        ticks: [],
        said: { name: "field" },
      };
    case "add":
    case "remove":
      return withParts(landed(machine), action.type, action.part);
    case "role":
      return {
        ...landed(machine),
        role: action.role,
        said: { name: action.role === 0 ? "boss" : "role" },
      };
    case "enter":
      return enter(landed(machine), action.travels);
    case "arrive":
      return arrive(from, action.part);
    case "land":
      return landed(from);
    case "tick": {
      const others = machine.ticks.filter((row) => row !== action.row);
      return {
        ...machine,
        ticks: action.on ? [...others, action.row] : others,
      };
    }
    case "print":
      return { ...landed(machine), isPaperOut: true, said: { name: "paper" } };
    case "fold":
      return {
        ...landed(machine),
        isPaperOut: false,
        said: { name: machine.parts.length > 0 ? "start" : "none" },
      };
    case "reset":
      return openMachine();
  }
}
