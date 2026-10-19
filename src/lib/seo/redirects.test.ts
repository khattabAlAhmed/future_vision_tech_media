import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Spec 0006, AC-13: redirectOrNotFound() and the timed read.
vi.mock("server-only", () => ({}));
const fetchSanity = vi.fn();
vi.mock("@/sanity/lib/fetch", () => ({ fetchSanity }));
const navigation = {
  notFound: vi.fn(() => {
    throw new Error("NEXT_NOT_FOUND");
  }),
  permanentRedirect: vi.fn((to: string) => {
    throw new Error(`PERMANENT ${to}`);
  }),
  redirect: vi.fn((to: string) => {
    throw new Error(`TEMPORARY ${to}`);
  }),
};
vi.mock("next/navigation", () => navigation);

const { findRedirect, getRedirectsWithin, redirectOrNotFound } =
  await import("./redirects");
const { redirectsQuery } = await import("@/sanity/lib/queries");

const list = [
  { from: "/old", exact: false, to: "/new", permanent: true },
  { from: "/brief", exact: false, to: "/new", permanent: false },
];

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://futurevision.example");
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
  fetchSanity.mockReset();
});

describe("getRedirectsWithin", () => {
  // covers: AC-13
  it("reads the published list tagged redirect", async () => {
    fetchSanity.mockResolvedValue(list);
    expect(await getRedirectsWithin()).toEqual(list);
    expect(fetchSanity).toHaveBeenCalledWith({
      query: redirectsQuery,
      tags: ["redirect"],
      perspective: "published",
      stega: false,
    });
  });

  // covers: AC-13
  it("gives up after 2 seconds", async () => {
    vi.useFakeTimers();
    fetchSanity.mockReturnValue(new Promise(() => {}));
    const read = getRedirectsWithin();
    const assertion = expect(read).rejects.toThrow(/2000 ms/);
    await vi.advanceTimersByTimeAsync(2000);
    await assertion;
  });
});

describe("findRedirect", () => {
  // covers: AC-13
  it("logs a failed read and returns null", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    fetchSanity.mockRejectedValue(new Error("down"));
    expect(
      await findRedirect(new URL("https://futurevision.example/ar/old")),
    ).toBeNull();
    expect(log).toHaveBeenCalledTimes(1);
  });
});

describe("redirectOrNotFound", () => {
  // covers: AC-13
  it("sends a permanent redirect within the same edition", async () => {
    fetchSanity.mockResolvedValue(list);
    await expect(redirectOrNotFound("/sa/old")).rejects.toThrow(
      "PERMANENT /sa/new",
    );
  });

  // covers: AC-13
  it("sends a temporary redirect when the entry is not permanent", async () => {
    fetchSanity.mockResolvedValue(list);
    await expect(redirectOrNotFound("/en/brief")).rejects.toThrow(
      "TEMPORARY /en/new",
    );
  });

  // covers: AC-13
  it("404s when nothing matches or the list cannot be read", async () => {
    fetchSanity.mockResolvedValue(list);
    await expect(redirectOrNotFound("/ar/missing")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );

    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchSanity.mockRejectedValue(new Error("down"));
    await expect(redirectOrNotFound("/ar/old")).rejects.toThrow(
      "NEXT_NOT_FOUND",
    );
  });
});
