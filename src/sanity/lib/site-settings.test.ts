import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const fetchSanity = vi.fn();
vi.mock("./fetch", () => ({ fetchSanity }));

const { getSiteSettings } = await import("./site-settings");
const { siteSettingsQuery } = await import("./queries");

afterEach(() => {
  vi.restoreAllMocks();
  fetchSanity.mockReset();
});

describe("getSiteSettings", () => {
  it("reads the published settings for the edition, tagged siteSettings", async () => {
    fetchSanity.mockResolvedValue({ brandShort: "Future Vision" });
    const settings = await getSiteSettings("ar", "sa");
    expect(settings).toEqual({ brandShort: "Future Vision" });
    expect(fetchSanity).toHaveBeenCalledWith({
      query: siteSettingsQuery,
      params: { locale: "ar", market: "sa" },
      tags: ["siteSettings"],
      perspective: "published",
      stega: false,
    });
  });

  it("passes draft mode options through to the read", async () => {
    fetchSanity.mockResolvedValue({ brandShort: null });
    await getSiteSettings("en", "sa", { perspective: "drafts", stega: true });
    expect(fetchSanity).toHaveBeenCalledWith(
      expect.objectContaining({ perspective: "drafts", stega: true }),
    );
  });

  // covers: AC-10 (a failed read hides the wordmark instead of breaking the page)
  it("returns null and logs the error when the read fails", async () => {
    const error = new Error("network down");
    fetchSanity.mockRejectedValue(error);
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(getSiteSettings("en", "ye")).resolves.toBeNull();
    expect(log).toHaveBeenCalledWith("Reading site settings failed.", error);
  });
});
