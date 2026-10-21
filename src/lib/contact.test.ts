import { describe, expect, it } from "vitest";

import { mailtoHref, telHref, whatsappHref } from "./contact";

describe("whatsappHref", () => {
  // covers: AC-11 (spec 0008)
  it("keeps only the digits of the number", () => {
    expect(whatsappHref("+967 700-000-001")).toBe("https://wa.me/967700000001");
  });

  // covers: AC-11 (spec 0008)
  it("adds the prefilled text, encoded", () => {
    expect(
      whatsappHref("+967700000001", "Hello, a quote for [Test] Web & apps?"),
    ).toBe(
      "https://wa.me/967700000001?text=Hello%2C%20a%20quote%20for%20%5BTest%5D%20Web%20%26%20apps%3F",
    );
  });

  // covers: AC-11 (spec 0008)
  it("encodes Arabic text", () => {
    const href = whatsappHref("+966500000000", "مرحبًا");
    expect(href.startsWith("https://wa.me/966500000000?text=%D9%85")).toBe(
      true,
    );
    expect(decodeURIComponent(href.split("?text=")[1] ?? "")).toBe("مرحبًا");
  });

  it("leaves the text out when there is none", () => {
    expect(whatsappHref("+967700000001", "")).toBe(
      "https://wa.me/967700000001",
    );
  });
});

describe("mailtoHref", () => {
  // covers: AC-11 (spec 0008)
  it("links the email, with the subject encoded", () => {
    expect(mailtoHref("test@example.com")).toBe("mailto:test@example.com");
    expect(mailtoHref(" test@example.com ", "A quote for Web & apps")).toBe(
      "mailto:test@example.com?subject=A%20quote%20for%20Web%20%26%20apps",
    );
  });
});

describe("telHref", () => {
  // covers: AC-13 (spec 0009)
  it("keeps the digits and one leading plus", () => {
    expect(telHref("+967 700-000-000")).toBe("tel:+967700000000");
    expect(telHref(" 0177 000 ")).toBe("tel:0177000");
    expect(telHref("++967")).toBe("tel:+967");
  });
});
