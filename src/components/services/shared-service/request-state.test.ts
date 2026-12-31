import { describe, expect, it } from "vitest";

import { requestLinks } from "../shared/request-links";
import {
  emptyRequest,
  longestAnswer,
  messageOf,
  requestReducer,
  sheetOf,
  type RequestAction,
  type RequestLine,
} from "./request-state";
import { wordsFor } from "./words";

const line = (key: string, text: string): RequestLine => ({
  key,
  text,
  plain: text,
});
const factors = [line("a", "عدد الشاشات"), line("b", "Languages")];
const needs = [line("a", "الشعار"), line("c", "A person who decides")];
const { paper } = wordsFor("ar").request;

const after = (...actions: RequestAction[]) =>
  sheetOf(actions.reduce(requestReducer, emptyRequest), factors, needs);
const write = (key: string, text: string): RequestAction => ({
  type: "write",
  key,
  text,
});
const tick = (key: string, isReady = true): RequestAction => ({
  type: "tick",
  key,
  isReady,
});

const bare = "طلب عرض سعر\nالخدمة: تصميم الواجهات";

describe("the sheet", () => {
  // covers: AC-I12 (spec 0023.9)
  it("holds only what was answered, in the page's order", () => {
    expect(after()).toEqual({ answers: [], ready: [] });
    expect(after(write("a", "  "), tick("c"), tick("c", false))).toEqual(
      after(),
    );
    expect(after(tick("c"), write("b", "two"), tick("a"))).toEqual({
      answers: [{ key: "b", name: "Languages", text: "two" }],
      ready: [
        { key: "a", text: "الشعار" },
        { key: "c", text: "A person who decides" },
      ],
    });
  });

  // covers: AC-I12
  it("takes one line of at most sixty letters", () => {
    const [answer] = after(write("a", " a  <b>&\n12 ")).answers;
    expect(answer?.text).toBe("a <b>& 12");
    const [long] = after(write("a", "x".repeat(200))).answers;
    expect(long?.text).toHaveLength(longestAnswer);
  });
});

describe("the message", () => {
  // covers: AC-I12
  it("names the service when nothing is answered", () => {
    expect(messageOf("تصميم الواجهات", after(), paper)).toBe(bare);
  });

  // covers: AC-I12
  it("has only the parts that were answered", () => {
    const messageAfter = (...actions: RequestAction[]) =>
      messageOf("تصميم الواجهات", after(...actions), paper);
    expect(messageAfter(write("a", "12"))).toBe(`${bare}\n\nعدد الشاشات: 12`);
    expect(messageAfter(tick("a"))).toBe(`${bare}\n\nالجاهز لدينا:\n- الشعار`);
    expect(messageAfter(tick("c"), write("b", "ar + en"))).toBe(
      `${bare}\n\nLanguages: ar + en\n\nالجاهز لدينا:\n- A person who decides`,
    );
  });

  // covers: AC-I12
  it("reaches both addresses whole, whatever signs it has", () => {
    const message = messageOf(
      "A & B",
      after(write("a", "100% #1 + C? <b>&x=1"), tick("a")),
      paper,
    );
    const [whatsapp, email] = requestLinks(
      { whatsapp: "+967 700000001", email: "test@example.com" },
      "Quote request: A & B",
      message,
    ).map(({ href }) => new URL(href).searchParams);
    expect(whatsapp?.get("text")).toBe(message);
    expect(email?.get("subject")).toBe("Quote request: A & B");
    expect(email?.get("body")).toBe(message.replaceAll("\n", "\r\n"));
  });
});
