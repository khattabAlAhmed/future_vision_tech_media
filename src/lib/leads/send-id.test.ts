import { describe, expect, it } from "vitest";

import { nextSend, readSendId, type Send } from "./send-id";

// Spec 0016, AC-8, AC-10 and AC-12.

const id = "0b9f5d1c-3a52-4f0e-8f6e-5d3c2b1a0f9e";

const form = (extra: Record<string, string> = {}) => {
  const data = new FormData();
  const values = {
    edition: "en",
    startedAt: "1800000000000",
    name: "Sara",
    company: "",
    email: "sara@example.com",
    phone: "",
    interest: "built",
    message: "We need a booking site for our clinic in Riyadh.",
    consent: "on",
    ...extra,
  };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const counter = () => {
  let made = 0;
  return () => `id-${(made += 1)}`;
};

describe("nextSend", () => {
  // covers: AC-8
  it("keeps the id while the same request is sent again", () => {
    const makeId = counter();
    const first = nextSend(null, form(), makeId);
    const again = nextSend(first, form(), makeId);
    expect(first.id).toBe("id-1");
    expect(again.id).toBe("id-1");
    expect(nextSend(again, form(), makeId).id).toBe("id-1");
  });

  // covers: AC-12
  it.each([
    ["name", "Sara Ahmed"],
    ["company", "Clinic"],
    ["email", "sara.a@example.com"],
    ["phone", "+967700000009"],
    ["interest", "both"],
    ["message", "We need a booking site for our clinic in Jeddah."],
  ])("makes a new id once the %s is edited", (field, value) => {
    const makeId = counter();
    const first = nextSend(null, form(), makeId);
    expect(nextSend(first, form({ [field]: value }), makeId).id).toBe("id-2");
  });

  it("tells apart long messages that differ only at the end", () => {
    const makeId = counter();
    const long = "a".repeat(5000);
    const first = nextSend(null, form({ message: `${long}b` }), makeId);
    const next = nextSend(first, form({ message: `${long}c` }), makeId);
    expect(next.id).not.toBe(first.id);
  });

  it("does not confuse text moved from one field to the next", () => {
    const makeId = counter();
    const first: Send = nextSend(
      null,
      form({ name: "Sara", company: "A" }),
      makeId,
    );
    const moved = nextSend(first, form({ name: "SaraA", company: "" }), makeId);
    expect(moved.id).not.toBe(first.id);
  });
});

describe("readSendId", () => {
  it("reads a UUID in any letter case", () => {
    expect(readSendId(form({ sendId: id }))).toBe(id);
    expect(readSendId(form({ sendId: id.toUpperCase() }))).toBe(id);
  });

  // covers: AC-10
  it.each([
    ["empty", ""],
    ["not a UUID", "42"],
    ["SQL", "'; drop table leads; --"],
    ["a UUID with more after it", `${id}0`],
    ["a UUID and a line break", `${id}\n`],
    ["oversized", "a".repeat(100_000)],
  ])("reads %s as no id", (_name, sendId) => {
    expect(readSendId(form({ sendId }))).toBeNull();
  });

  // covers: AC-10 (a send without JavaScript)
  it("reads a missing id or a file as no id", () => {
    expect(readSendId(form())).toBeNull();
    const data = form();
    data.set("sendId", new File([id], "id.txt"));
    expect(readSendId(data)).toBeNull();
  });
});
