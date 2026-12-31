import { describe, expect, it } from "vitest";

import { requestLinks } from "../shared/request-links";
import {
  fieldNames,
  machineReducer,
  openMachine,
  partNames,
  type MachineAction,
} from "./machine-state";
import { messageOf, paperLines } from "./request";
import { sentenceOf } from "./sentence";
import { systemWords } from "./words";

const ways = { whatsapp: "+967 700000001", email: " test@example.com " };
const locales = ["ar", "en"] as const;

/** What an app reads from the address, without opening it. */
const textIn = (href: string, name: string) =>
  new URL(href).searchParams.get(name);

describe("the message", () => {
  // covers: AC-C5 (spec 0023.5)
  it("holds the title, the field, the parts and the roles of the sheet", () => {
    const { paper, fields } = systemWords.en.stage.machine;
    const lines = paperLines(
      { field: "store", parts: ["report", "stock"] },
      paper,
      fields,
    );
    expect(messageOf(paper.title, lines, "en").split("\n")).toEqual([
      "Custom system",
      "Field: Shop",
      "Parts: Stock, Reports",
      `Roles: ${fields.store.roles.join(", ")}`,
    ]);
  });

  // covers: AC-C5
  it("holds what is on the sheet and nothing else, for every choice", () => {
    for (const locale of locales) {
      const { paper, fields } = systemWords[locale].stage.machine;
      for (const field of fieldNames) {
        for (let bits = 0; bits < 2 ** partNames.length; bits++) {
          const parts = partNames.filter((_, i) => bits & (1 << i));
          const lines = paperLines({ field, parts }, paper, fields);
          const values = lines.flatMap((line) => line.values);
          expect(values).toEqual([
            fields[field].name,
            ...parts.map((part) => fields[field][part].name),
            ...fields[field].roles,
          ]);
          const message = messageOf(paper.title, lines, locale);
          const words = [
            paper.title,
            ...lines.flatMap(({ name, values }) => [name, ...values]),
          ];
          // Take away what the sheet shows, and only the signs are left.
          const rest = words
            .toSorted((a, b) => b.length - a.length)
            .reduce((text, word) => text.replace(word, ""), message);
          expect(rest).toMatch(/^[\n:,، ]*$/);
          expect(message.split("\n")).toHaveLength(parts.length ? 4 : 3);
        }
      }
    }
  });
});

describe("the addresses", () => {
  const message = "نظام مخصص\nالمجال: عيادة\nA & B = 100% + C?";

  // covers: AC-C5
  it("carry the whole message to the number and the address", () => {
    const [whatsapp, email] = requestLinks(ways, "نظام مخصص", message);
    expect(whatsapp?.way).toBe("whatsapp");
    expect(whatsapp?.href).toMatch(/^https:\/\/wa\.me\/967700000001\?text=/);
    expect(textIn(whatsapp?.href ?? "", "text")).toBe(message);

    expect(email?.way).toBe("email");
    expect(email?.href).toMatch(/^mailto:test@example\.com\?subject=/);
    expect(textIn(email?.href ?? "", "subject")).toBe("نظام مخصص");
    expect(textIn(email?.href ?? "", "body")).toBe(
      message.replaceAll("\n", "\r\n"),
    );
    for (const link of [whatsapp, email])
      expect(link?.href).toMatch(/^[\x21-\x7e]+$/);
  });

  // covers: AC-C5
  it("are only those that site settings holds", () => {
    const waysOf = (some: typeof ways | Record<keyof typeof ways, null>) =>
      requestLinks(some, "T", "M").map(({ way }) => way);
    expect(waysOf(ways)).toEqual(["whatsapp", "email"]);
    expect(
      requestLinks({ ...ways, email: null }, "T", "M").map(({ way }) => way),
    ).toEqual(["whatsapp"]);
    expect(
      requestLinks({ ...ways, whatsapp: null }, "T", "M").map(({ way }) => way),
    ).toEqual(["email"]);
    expect(waysOf({ whatsapp: null, email: null })).toEqual([]);
  });
});

describe.each(locales)("the line under the machine in %s", (locale) => {
  const words = systemWords[locale].stage.machine;
  const say = (...actions: MachineAction[]) =>
    sentenceOf(actions.reduce(machineReducer, openMachine()), words, locale);

  // covers: AC-C3
  it("names the parts the entry reached", () => {
    const { book, people, report } = words.fields.clinic;
    const sentence = say({ type: "enter", travels: false });
    for (const { name } of [book, people, report])
      expect(sentence).toContain(name);
    expect(sentence).not.toContain(words.fields.clinic.money.name);
  });

  // covers: AC-C3
  it("says so when there are no parts", () => {
    const clear = (["book", "people", "report"] as const).map(
      (part): MachineAction => ({ type: "remove", part }),
    );
    expect(say(...clear, { type: "enter", travels: true })).toBe(
      words.say.none,
    );
  });

  // covers: AC-C2, AC-C4
  it("never leaves a name open", () => {
    const all: MachineAction[] = [
      { type: "add", part: "money" },
      { type: "remove", part: "book" },
      { type: "field", field: "events" },
      { type: "role", role: 1 },
      { type: "role", role: 0 },
      { type: "print" },
      { type: "fold" },
      { type: "enter", travels: false },
    ];
    for (const action of all) {
      const sentence = say(action);
      expect(sentence).not.toMatch(/[{}]|\s{2}/);
      expect(sentence.trim()).toBe(sentence);
    }
  });
});
