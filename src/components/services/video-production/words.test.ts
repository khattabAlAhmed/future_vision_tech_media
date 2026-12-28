import { readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { stageCount, shotSeconds } from "./road-state";
import { videoWords } from "./words";

const textsIn = (value: unknown): string[] =>
  typeof value === "string"
    ? [value]
    : typeof value === "object" && value !== null
      ? Object.values(value).flatMap(textsIn)
      : [];

describe("the words", () => {
  // covers: AC-V1 (spec 0023.7)
  it("are never blank, and never the same in both languages", () => {
    const [ar, en] = [textsIn(videoWords.ar), textsIn(videoWords.en)];
    for (const text of [...ar, ...en]) expect(text.trim()).toBe(text);
    expect([...ar, ...en]).not.toContain("");
    expect(ar).toHaveLength(en.length);
    expect(ar.filter((text) => en.includes(text))).toEqual([]);
  });

  // covers: AC-V7
  it("say that the scene is drawn and the café is invented", () => {
    expect(videoWords.ar.stage.note).toMatch(/مرسوم بالحاسوب.*ليس من تصويرنا/);
    expect(videoWords.en.stage.note).toMatch(/computer.*not our/i);
    expect(videoWords.ar.road.text).toContain("غير حقيقي");
    expect(videoWords.en.road.text).toMatch(/invented|made up|fictional/i);
  });

  // Without graphics the frame stays as it is, and only the plan follows.
  it("say what really changes on a device without graphics", () => {
    expect(videoWords.ar.stage.say.still).toMatch(/المخطط فقط/);
    expect(videoWords.en.stage.say.still).toMatch(/plan only/);
  });

  // covers: AC-V8, AC-V9, AC-V10
  it("have as many stages, shots, types and hours in both languages", () => {
    for (const { road, kinds, day } of Object.values(videoWords)) {
      expect(road.stages).toHaveLength(stageCount);
      expect(road.say).toHaveLength(stageCount);
      expect(road.shots).toHaveLength(shotSeconds.length);
      expect(kinds.rows).toHaveLength(6);
      expect(day.rows).toHaveLength(8);
    }
  });

  // Everything but the page itself may be loaded in the browser. It gets its
  // words as props, so nobody downloads both languages.
  it("are read by the page alone; the other files import only types", () => {
    const folder = new URL("./", import.meta.url);
    const reads = /import\s+(?!type\b)[^;]*?from\s+["']\.\/words["']/;
    expect(
      readdirSync(folder)
        .filter((name) => /\.tsx?$/.test(name) && !name.includes(".test."))
        .filter((name) =>
          reads.test(readFileSync(new URL(name, folder), "utf8")),
        ),
    ).toEqual(["video-production-page.tsx"]);
  });
});
