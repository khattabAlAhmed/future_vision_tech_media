import { describe, expect, it } from "vitest";

import { isOpenAfter, isOpenAfterKey } from "./handle";

// Spec 0023.1, AC-W2: when the page opens and closes.

describe("letting go of the handle", () => {
  // covers: AC-W2
  it("after a drag opens past halfway and closes before it", () => {
    for (const wasOpen of [true, false]) {
      expect(isOpenAfter("drag", wasOpen, 51)).toBe(true);
      expect(isOpenAfter("drag", wasOpen, 100)).toBe(true);
      expect(isOpenAfter("drag", wasOpen, 50)).toBe(false);
      expect(isOpenAfter("drag", wasOpen, 0)).toBe(false);
    }
  });

  // covers: AC-W2
  it("without a drag does the other thing, wherever the browser put it", () => {
    expect(isOpenAfter("tap", false, 0)).toBe(true);
    expect(isOpenAfter("tap", false, 40)).toBe(true);
    expect(isOpenAfter("tap", true, 100)).toBe(false);
  });

  // covers: AC-W2
  it("changes nothing when the finger scrolled the page", () => {
    expect(isOpenAfter("scroll", false, 90)).toBe(false);
    expect(isOpenAfter("scroll", true, 10)).toBe(true);
  });
});

describe("the handle's keys", () => {
  // covers: AC-W2
  it("open toward the end of the line, in both directions", () => {
    expect(isOpenAfterKey("ArrowRight", false, "ltr")).toBe(true);
    expect(isOpenAfterKey("ArrowLeft", true, "ltr")).toBe(false);
    expect(isOpenAfterKey("ArrowLeft", false, "rtl")).toBe(true);
    expect(isOpenAfterKey("ArrowRight", true, "rtl")).toBe(false);
  });

  // covers: AC-W2
  it("go to either end, toggle, or leave the key to the browser", () => {
    for (const dir of ["ltr", "rtl"] as const) {
      for (const key of ["Home", "PageDown", "ArrowDown"]) {
        expect(isOpenAfterKey(key, true, dir), key).toBe(false);
      }
      for (const key of ["End", "PageUp", "ArrowUp"]) {
        expect(isOpenAfterKey(key, false, dir), key).toBe(true);
      }
      expect(isOpenAfterKey("Enter", false, dir)).toBe(true);
      expect(isOpenAfterKey(" ", true, dir)).toBe(false);
      expect(isOpenAfterKey("Tab", true, dir)).toBeNull();
      expect(isOpenAfterKey("Escape", true, dir)).toBeNull();
    }
  });
});
