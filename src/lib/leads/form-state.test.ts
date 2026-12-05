import { describe, expect, it } from "vitest";

import { readLeadValues, withValues } from "./form-state";

// Spec 0016, AC-2: the form shows the visitor's values again.

const form = (entries: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(entries)) data.set(key, value);
  return data;
};

describe("readLeadValues", () => {
  it("keeps the values as typed and narrows the interest", () => {
    expect(
      readLeadValues(form({ name: " Sara ", interest: "both", consent: "on" })),
    ).toMatchObject({ name: " Sara ", interest: "both", consent: true });
    expect(readLeadValues(form({ interest: "price" })).interest).toBe("");
  });

  it("caps very long input", () => {
    expect(
      readLeadValues(form({ message: "a".repeat(9000) })).message,
    ).toHaveLength(4000);
  });
});

describe("withValues", () => {
  it("adds values to an invalid or failed state, never to a sent one", () => {
    const data = form({ name: "Sara" });
    expect(
      withValues({ status: "invalid", errors: {} }, data).values?.name,
    ).toBe("Sara");
    expect(
      withValues({ status: "failed", reason: "limit" }, data).values?.name,
    ).toBe("Sara");
    expect(withValues({ status: "sent", reference: "AB" }, data)).toEqual({
      status: "sent",
      reference: "AB",
    });
  });
});
