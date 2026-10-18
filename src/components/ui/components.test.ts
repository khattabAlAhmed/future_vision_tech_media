import { createElement, isValidElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { hrefKind } from "./link-href";
import { MediaFrame } from "./media-frame";
import { StatRow } from "./stat-row";

// Server components are plain functions; these call them directly.
vi.mock("@/lib/i18n/current", () => ({
  getEdition: async () => ({ edition: "en", locale: "en", market: "ye" }),
}));

const { Button } = await import("./button");
const { TextLink } = await import("./text-link");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("hrefKind", () => {
  it("sorts internal paths, other links and empty or # links", () => {
    expect(hrefKind("/en/work")).toBe("internal");
    expect(hrefKind("https://example.com")).toBe("plain");
    expect(hrefKind("mailto:hello@example.com")).toBe("plain");
    expect(hrefKind("//evil.example")).toBe("plain");
    expect(hrefKind("#main")).toBe("plain");
    expect(hrefKind("#")).toBe("invalid");
    expect(hrefKind("  ")).toBe("invalid");
  });
});

describe("components never render empty or fake content", () => {
  // covers: AC-10 (spec 0004)
  it("StatRow renders nothing without all three numbers", () => {
    expect(StatRow({ stats: null, locale: "en" })).toBeNull();
    const row = StatRow({
      stats: { projects: 12, years: 5, clients: 9 },
      locale: "ar",
    });
    expect(isValidElement(row)).toBe(true);
  });

  it("MediaFrame renders nothing without media", () => {
    expect(MediaFrame({ ratio: "16/9" })).toBeNull();
    expect(MediaFrame({ ratio: "16/9", children: null })).toBeNull();
    expect(
      isValidElement(
        MediaFrame({ ratio: "16/9", children: createElement("img") }),
      ),
    ).toBe(true);
  });

  it("Button and TextLink throw on # or empty links in development", async () => {
    vi.stubEnv("NODE_ENV", "development");
    await expect(Button({ href: "#", children: "Go" })).rejects.toThrow(
      /never point to "#"/,
    );
    await expect(TextLink({ href: "", children: "Go" })).rejects.toThrow(
      /never point to "#"/,
    );
  });

  it("render the label as plain text elsewhere and log the error", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    const button = await Button({ href: "#", children: "Go" });
    const link = await TextLink({ href: "#", children: "Go" });
    expect(isValidElement(button) && button.type).toBe("span");
    expect(isValidElement(link) && link.type).toBe("span");
    expect(log).toHaveBeenCalledTimes(2);
  });
});
