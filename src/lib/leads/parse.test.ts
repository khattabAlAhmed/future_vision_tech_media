import { describe, expect, it } from "vitest";

import {
  leadReference,
  looksAutomated,
  minFillMs,
  normalizePhone,
  parseLead,
} from "./parse";

// Spec 0016, AC-2, AC-4.

const form = (values: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

const valid = {
  name: "  Sara   Ali ",
  email: "Sara@Example.com",
  phone: "",
  company: "",
  interest: "both",
  message: "We need a new website and a launch film for our clinic.",
  consent: "on",
};

describe("parseLead", () => {
  // covers: AC-2
  it("accepts a valid request and tidies its values", () => {
    expect(parseLead(form(valid))).toEqual({
      ok: true,
      lead: {
        name: "Sara Ali",
        email: "sara@example.com",
        phone: null,
        company: null,
        interest: "both",
        message: "We need a new website and a launch film for our clinic.",
      },
    });
  });

  // covers: AC-2
  it("names every invalid field", () => {
    const result = parseLead(form({ message: "short" }));
    expect(result).toEqual({
      ok: false,
      errors: {
        name: "required",
        contact: "oneOfEmailOrPhone",
        interest: "required",
        message: "tooShort",
        consent: "required",
      },
    });
  });

  // covers: AC-2
  it("checks the email and phone shapes", () => {
    const result = parseLead(
      form({ ...valid, email: "not-an-email", phone: "12" }),
    );
    expect(result.ok ? null : result.errors).toEqual({
      email: "invalidEmail",
      phone: "invalidPhone",
    });
  });

  it("accepts a phone alone", () => {
    const result = parseLead(
      form({ ...valid, email: "", phone: "00967 777 123 456" }),
    );
    expect(result.ok && result.lead.phone).toBe("+967777123456");
  });

  it("keeps the message's paragraphs but folds extra blank lines", () => {
    const message =
      "First line of the brief.\r\n\r\n\r\n\r\nSecond   paragraph here.";
    const result = parseLead(form({ ...valid, message }));
    expect(result.ok && result.lead.message).toBe(
      "First line of the brief.\n\nSecond paragraph here.",
    );
  });

  it("refuses an unknown interest and an over long message", () => {
    const result = parseLead(
      form({ ...valid, interest: "price", message: "x".repeat(2001) }),
    );
    expect(result.ok ? null : result.errors).toEqual({
      interest: "required",
      message: "tooLong",
    });
  });
});

describe("normalizePhone", () => {
  it("keeps international digits only", () => {
    expect(normalizePhone("+966 50 000 0000")).toBe("+966500000000");
    expect(normalizePhone("(777) 123-456")).toBe("777123456");
    expect(normalizePhone("call me")).toBeNull();
  });
});

describe("looksAutomated", () => {
  const now = 1_000_000;

  // covers: AC-4
  it("flags a filled honeypot", () => {
    expect(looksAutomated(form({ website: "http://spam" }), now)).toBe(true);
  });

  // covers: AC-4
  it("flags a request sent too soon after the first focus", () => {
    expect(
      looksAutomated(form({ startedAt: String(now - minFillMs + 1) }), now),
    ).toBe(true);
    expect(
      looksAutomated(form({ startedAt: String(now - minFillMs) }), now),
    ).toBe(false);
  });

  it("lets a request without a stamp through (no JavaScript)", () => {
    expect(looksAutomated(form({}), now)).toBe(false);
    expect(looksAutomated(form({ startedAt: "garbage" }), now)).toBe(false);
  });
});

describe("leadReference", () => {
  it("is the first 8 characters of the id, upper case", () => {
    expect(leadReference("3f2a9c1e-7b44-4d2e-9a10-0c5b2f6e8d11")).toBe(
      "3F2A9C1E",
    );
  });
});
