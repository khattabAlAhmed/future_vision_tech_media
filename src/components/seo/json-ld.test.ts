import { describe, expect, it } from "vitest";

import { serializeJsonLd } from "./json-ld";

// Spec 0006, AC-10.
describe("serializeJsonLd", () => {
  // covers: AC-10
  it("escapes every < so content can never close the script tag", () => {
    const text = serializeJsonLd({
      "@type": "Thing",
      name: "</script><script>alert(1)</script>",
    });
    expect(text).not.toContain("<");
    expect(text).toContain("\\u003c/script>");
    expect(JSON.parse(text)).toEqual({
      "@type": "Thing",
      name: "</script><script>alert(1)</script>",
    });
  });
});
