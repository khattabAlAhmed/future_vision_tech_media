import { describe, expect, it } from "vitest";

import { leadEmail } from "./lead-email";

// Spec 0016, AC-3.

const lead = {
  name: "Sara",
  email: "sara@example.com",
  phone: null,
  company: "Clinic",
  interest: "both" as const,
  message: "Line one.\n\nLine two.",
};
const meta = {
  edition: "sa" as const,
  locale: "ar" as const,
  market: "sa" as const,
  page: "/sa/contact",
  ipHash: "hash",
  now: Date.UTC(2026, 11, 5, 10, 0),
  reference: "3F2A9C1E",
};

describe("leadEmail", () => {
  it("names the reference and the visitor in the subject", () => {
    expect(leadEmail(lead, meta).subject).toBe(
      "طلب جديد / New request 3F2A9C1E: Sara",
    );
  });

  it("lists the filled fields and the message, never the address hash", () => {
    const { text } = leadEmail(lead, meta);
    expect(text).toContain("الجهة / Company: Clinic");
    expect(text).toContain("السوق / Market: السعودية / Saudi Arabia");
    expect(text).toContain("Line one.\n\nLine two.");
    expect(text).not.toContain("الهاتف");
    expect(text).not.toContain("hash");
  });

  it("warns the team when the request was not stored", () => {
    const { subject, text } = leadEmail(lead, { ...meta, reference: null });
    expect(subject).toBe("طلب جديد / New request: Sara");
    expect(text).toContain("not stored in the database");
  });
});
