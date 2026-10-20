import { describe, expect, it } from "vitest";

import { parseYouTubeId, youTubeWatchUrl } from "./youtube";

// Spec 0007, AC-6 and AC-7.

const id = "5csiSezmW4w";

describe("parseYouTubeId", () => {
  // covers: AC-7
  it("reads every accepted form", () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${id}`,
      `https://youtube.com/watch?v=${id}`,
      `https://m.youtube.com/watch?v=${id}`,
      `https://www.youtube.com/embed/${id}`,
      `https://youtu.be/${id}`,
    ]) {
      expect(parseYouTubeId(url)).toBe(id);
    }
  });

  // covers: AC-7
  it("ignores t, list and every other parameter", () => {
    expect(
      parseYouTubeId(`https://www.youtube.com/watch?list=PL1&v=${id}&t=42s`),
    ).toBe(id);
    expect(parseYouTubeId(`https://youtu.be/${id}?t=10&si=abc`)).toBe(id);
  });

  // covers: AC-7
  it("rejects Shorts, live, playlist only and malformed links", () => {
    for (const url of [
      `https://www.youtube.com/shorts/${id}`,
      `https://www.youtube.com/live/${id}`,
      "https://www.youtube.com/playlist?list=PL1234567890",
      "https://www.youtube.com/watch?v=short",
      `https://www.youtube.com/watch?v=${id}x`,
      `http://www.youtube.com/watch?v=${id}`,
      `https://www.youtube.com.evil.example/watch?v=${id}`,
      `https://youtu.be/${id}/extra`,
      "not a url",
      "",
      undefined,
    ]) {
      expect(parseYouTubeId(url)).toBeNull();
    }
  });

  it("builds the public watch link", () => {
    expect(youTubeWatchUrl(id)).toBe(`https://www.youtube.com/watch?v=${id}`);
  });
});
