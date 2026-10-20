import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { en } from "@/lib/i18n/dictionaries/en";

// Server components are plain functions; these call them directly.
vi.mock("@/lib/i18n/current", () => ({
  getEdition: async () => ({ edition: "en", locale: "en", market: "ye" }),
}));

const { QuoteBlock } = await import("./quote-block");

const props = {
  title: "[Test] Web development",
  side: "built" as const,
  text: en.ui.service.cta,
};

/** Resolves the async Buttons inside the returned tree, then renders it. */
async function render(element: unknown): Promise<string> {
  const resolve = async (node: unknown): Promise<unknown> => {
    if (Array.isArray(node)) return Promise.all(node.map(resolve));
    if (typeof node !== "object" || node === null || !("props" in node)) {
      return node;
    }
    const { type, props: nodeProps } = node as {
      type: unknown;
      props: Record<string, unknown>;
    };
    if (typeof type === "function") {
      return resolve(await (type as (p: unknown) => unknown)(nodeProps));
    }
    const children = await resolve(nodeProps.children);
    return createElement(type as string, { ...nodeProps, children } as never);
  };
  return renderToStaticMarkup((await resolve(element)) as never);
}

afterEach(() => vi.restoreAllMocks());

describe("QuoteBlock", () => {
  // covers: AC-11 (spec 0008)
  it("puts WhatsApp first with the service named, then email", async () => {
    const html = await render(
      QuoteBlock({
        ...props,
        whatsapp: "+967 700000001",
        email: "test@example.com",
      }),
    );
    const message = encodeURIComponent(
      "Hello, I would like a quote for [Test] Web development.",
    );
    const whatsapp = html.indexOf(`https://wa.me/967700000001?text=${message}`);
    const email = html.indexOf(`mailto:test@example.com?subject=${message}`);
    expect(whatsapp).toBeGreaterThan(-1);
    expect(email).toBeGreaterThan(whatsapp);
    expect(html).toContain('target="_blank"');
    expect(html).toContain("Request a quote");
    expect(html).not.toMatch(/href="#?"/);
  });

  // covers: AC-11 (spec 0008)
  it("leaves out an action whose value is missing", async () => {
    const html = await render(
      QuoteBlock({ ...props, whatsapp: " ", email: "test@example.com" }),
    );
    expect(html).not.toContain("wa.me");
    expect(html).toContain("mailto:test@example.com");
  });

  // covers: AC-11 (spec 0008)
  it("renders nothing, and logs, when both are missing", () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(
      QuoteBlock({ ...props, whatsapp: null, email: undefined }),
    ).toBeNull();
    expect(error).toHaveBeenCalledOnce();
  });
});
