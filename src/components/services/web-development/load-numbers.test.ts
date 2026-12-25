import { describe, expect, it } from "vitest";

import { loadNumbers, type LoadedFile, type LoadEntries } from "./load-numbers";

// Spec 0023.1, AC-W6: real numbers, or none.

const path = "/en/services/web-development";
const file = (
  name: string,
  startTime: number,
  responseEnd: number,
  kilobytes = 10,
): LoadedFile => ({
  name: `https://site.test${name}`,
  startTime,
  responseEnd,
  encodedBodySize: kilobytes * 1024,
  transferSize: 0,
});

const visit: LoadEntries = {
  page: { ...file(path, 0, 200, 30), loadEventEnd: 1000 },
  files: [
    file("/_next/static/css/a.css", 210, 300),
    file("/_next/static/media/a.woff2", 220, 400),
    file("/_next/static/media/b.woff2", 230, 600),
    file("/_next/static/chunks/a.js?v=2", 240, 700, 50),
    file("/art/web/front.avif", 250, 500, 40),
  ],
  firstPaint: 640,
  largest: 1260,
  hiddenAt: undefined,
  path,
};

describe("loadNumbers", () => {
  // covers: AC-W6
  it("reads the three numbers", () => {
    const numbers = loadNumbers(visit);
    expect(numbers.firstText).toBe("0.6");
    expect(numbers.largest).toBe("1.3");
    expect(numbers.kilobytes).toBe(150);
    expect(numbers.isOtherPage).toBe(false);
  });

  // covers: AC-W6
  it("gives one bar for each kind of file, from its first to its last", () => {
    const { bars, goodAt } = loadNumbers(visit);
    expect(bars.map(({ row }) => row)).toEqual([
      "page",
      "style",
      "font",
      "code",
      "image",
    ]);
    // 78% of the width is three seconds.
    const at = (time: number) => Number(((time / 3000) * 78).toFixed(2));
    expect(bars[2]).toEqual({ row: "font", from: at(220), to: at(600) });
    expect(goodAt).toBe(at(2500));
  });

  // covers: AC-W6
  it("leaves out what the visitor asked for after the load", () => {
    const late = file("/art/web/turn-ltr.avif", 4000, 5000, 200);
    const files = [...visit.files, late];
    expect(loadNumbers({ ...visit, files })).toEqual(loadNumbers(visit));
  });

  // covers: AC-W6
  it("says nothing where the browser gave nothing", () => {
    const numbers = loadNumbers({
      page: undefined,
      files: [],
      firstPaint: undefined,
      largest: undefined,
      hiddenAt: undefined,
      path,
    });
    expect(numbers).toMatchObject({
      firstText: null,
      largest: null,
      kilobytes: null,
      isOtherPage: false,
      bars: [],
    });
  });

  // covers: AC-W6
  it("gives no size before the end of the load, or without any sizes", () => {
    const page = { ...file(path, 0, 200, 30), loadEventEnd: 0 };
    expect(loadNumbers({ ...visit, page }).kilobytes).toBeNull();
    const hidden = (item: LoadedFile) => ({ ...item, encodedBodySize: 0 });
    expect(
      loadNumbers({
        ...visit,
        page: { ...hidden(page), loadEventEnd: 1000 },
        files: visit.files.map(hidden),
      }).kilobytes,
    ).toBeNull();
  });

  // covers: AC-W6
  it("gives no time that passed in a tab in the background", () => {
    const numbers = loadNumbers({ ...visit, hiddenAt: 700 });
    expect(numbers.firstText).toBe("0.6");
    expect(numbers.largest).toBeNull();
  });

  // covers: AC-W6
  it("counts from when the visitor asked for a page prepared earlier", () => {
    const page = { ...file(path, 0, 200, 30), loadEventEnd: 1000 };
    const numbers = loadNumbers({
      ...visit,
      page: { ...page, activationStart: 600 },
    });
    expect(numbers.largest).toBe("0.7");
    expect(numbers.bars[0]?.from).toBe(0);
  });

  // covers: AC-W6
  it("says when the numbers belong to the page opened first", () => {
    const page = { ...file("/en", 0, 200, 30), loadEventEnd: 1000 };
    expect(loadNumbers({ ...visit, page }).isOtherPage).toBe(true);
  });

  // covers: AC-W6
  it("keeps every bar and mark on the chart when the load was slow", () => {
    const slow = [file("/_next/static/chunks/a.js", 300, 14_000)];
    const { bars, ticks, goodAt } = loadNumbers({ ...visit, files: slow });
    const places = [
      ...bars.flatMap(({ from, to }) => [from, to]),
      ...ticks.map(({ at }) => at),
      goodAt,
    ];
    expect(Math.min(...places)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...places)).toBeLessThanOrEqual(78);
    expect(ticks.length).toBeLessThan(12);
    expect(ticks.some(({ seconds }) => seconds === 2.5)).toBe(false);
  });
});
