import { beforeEach, describe, expect, it, vi } from "vitest";

import { brandHex } from "@/lib/brand/colors";

// Spec 0020.4, AC-Y6: the web manifest and the icons it names.
const getSiteSettings = vi.fn();
vi.mock("@/sanity/lib/site-settings", () => ({ getSiteSettings }));

const { default: manifest } = await import("@/app/manifest");
const { generateImageMetadata } = await import("@/app/icon");

describe("the web manifest", () => {
  beforeEach(() => {
    getSiteSettings.mockImplementation((locale: string) =>
      Promise.resolve({
        brandShort:
          locale === "ar"
            ? "فيوتشر فيجن | تقنية وإعلام"
            : "Future Vision | Tech & Media",
      }),
    );
  });

  // covers: AC-Y6
  it("carries both name forms from site settings and the dark ground", async () => {
    expect(await manifest()).toMatchObject({
      name: "فيوتشر فيجن | تقنية وإعلام / Future Vision | Tech & Media",
      short_name: "فيوتشر فيجن",
      start_url: "/",
      background_color: brandHex["ink-950"],
      theme_color: brandHex["ink-950"],
    });
  });

  // covers: AC-Y6
  it("names exactly the icons icon.tsx draws, at their real sizes", async () => {
    const drawn = generateImageMetadata().map(({ id, size, contentType }) => ({
      src: `/icon/${id}`,
      sizes: `${size.width}x${size.height}`,
      type: contentType,
    }));
    const { icons = [] } = await manifest();
    expect(icons.map(({ src, sizes, type }) => ({ src, sizes, type }))).toEqual(
      drawn,
    );
    expect(icons.find(({ purpose }) => purpose === "maskable")?.src).toBe(
      "/icon/maskable",
    );
  });

  it("fails rather than ship a nameless app", async () => {
    getSiteSettings.mockResolvedValue(null);
    await expect(manifest()).rejects.toThrow(/could not be read/);
  });
});
