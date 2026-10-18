import { createElement, isValidElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { hrefKind } from "./link-href";
import { MediaFrame } from "./media-frame";
import { Stat } from "./stat";
import { StatRow } from "./stat-row";

// Server components are plain functions; these call them directly.
vi.mock("@/lib/i18n/current", () => ({
  getEdition: async () => ({ edition: "en", locale: "en", market: "ye" }),
}));

const getSiteSettings = vi.fn();
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings }));
const published = { perspective: "published", stega: false };
const getDynamicFetchOptions = vi.fn(async () => published);
vi.mock("@/sanity/lib/live", () => ({ getDynamicFetchOptions }));

const { Button } = await import("./button");
const { TextLink } = await import("./text-link");
const { Wordmark } = await import("./wordmark");

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  getSiteSettings.mockReset();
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

  it("trims spaces before deciding", () => {
    expect(hrefKind(" /en ")).toBe("internal");
    expect(hrefKind(" # ")).toBe("invalid");
  });
});

describe("Stat", () => {
  // covers: AC-6
  it("puts the plus before the digits in Arabic and after them in English", () => {
    const ar = renderToStaticMarkup(
      Stat({ value: 12, label: "المشاريع", locale: "ar", plus: true }),
    );
    const en = renderToStaticMarkup(
      Stat({ value: 12, label: "projects", locale: "en", plus: true }),
    );
    expect(ar).toContain('<bdi dir="ltr">+12</bdi>');
    expect(en).toContain('<bdi dir="ltr">12+</bdi>');
  });

  // covers: AC-6
  it("groups large numbers with Latin digits in both languages", () => {
    for (const locale of ["ar", "en"] as const) {
      const html = renderToStaticMarkup(
        Stat({ value: 1200, label: "clients", locale }),
      );
      expect(html).toContain('<bdi dir="ltr">1,200</bdi>');
    }
  });

  it("shows the label as the term and the number as its value", () => {
    const html = renderToStaticMarkup(
      Stat({ value: 5, label: "years", locale: "en" }),
    );
    expect(html).toMatch(/<dt[^>]*>years<\/dt>/);
    expect(html).toMatch(/<dd[^>]*><bdi dir="ltr">5<\/bdi><\/dd>/);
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

  // covers: AC-6, AC-10
  it("StatRow lists all three numbers, only the projects with a plus", () => {
    const html = renderToStaticMarkup(
      StatRow({ stats: { projects: 12, years: 5, clients: 9 }, locale: "ar" }),
    );
    const values = [...html.matchAll(/<bdi dir="ltr">([^<]+)<\/bdi>/g)].map(
      (match) => match[1],
    );
    expect(values).toEqual(["+12", "5", "9"]);
    expect(html.startsWith("<dl")).toBe(true);
  });

  // covers: AC-10
  it("Wordmark shows the trimmed brand for the page's language and market", async () => {
    getSiteSettings.mockResolvedValue({ brandShort: "  Future Vision  " });
    const mark = await Wordmark({});
    expect(getSiteSettings).toHaveBeenCalledWith("en", "ye", published);
    expect(renderToStaticMarkup(mark ?? createElement("i"))).toMatch(
      />Future Vision<\/span>$/,
    );
  });

  it("Wordmark follows the editor's draft in draft mode", async () => {
    const drafts = { perspective: "drafts", stega: true };
    getDynamicFetchOptions.mockResolvedValueOnce(drafts);
    getSiteSettings.mockResolvedValue({ brandShort: "" });
    expect(await Wordmark({})).toBeNull();
    expect(getSiteSettings).toHaveBeenCalledWith("en", "ye", drafts);
  });

  // covers: AC-10
  it.each([
    ["the read fails", null],
    ["brandShort is missing", {}],
    ["brandShort is only spaces", { brandShort: "   " }],
  ])("Wordmark renders nothing when %s", async (_, settings) => {
    getSiteSettings.mockResolvedValue(settings);
    expect(await Wordmark({})).toBeNull();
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
