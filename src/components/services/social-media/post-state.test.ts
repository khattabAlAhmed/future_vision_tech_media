import { describe, expect, it } from "vitest";

import { messageBoxes } from "./plan";
import {
  newPost,
  postReducer,
  sharedWords,
  type PostAction,
  type PostState,
} from "./post-state";

const after = (...actions: PostAction[]): PostState =>
  actions.reduce(postReducer, newPost);
const change = (what: Extract<PostAction, { type: "change" }>["change"]) =>
  ({ type: "change", change: what }) as const;

describe("one post until it is approved", () => {
  // covers: AC-H10
  it("needs a new approval after any change", () => {
    const approved = after({ type: "approve" });
    expect(approved.seal).toBe("done");
    for (const what of [
      { tone: "local" },
      { length: "short" },
      { picture: "cut" },
      { place: "x" },
    ] as const)
      expect(postReducer(approved, change(what)).seal).toBe("again");
  });

  // covers: AC-H10
  it("waits before the first approval, and after it is taken back", () => {
    expect(after(change({ tone: "simple" })).seal).toBe("wait");
    expect(after({ type: "approve" }, { type: "undo" }).seal).toBe("wait");
  });

  // covers: AC-H10
  it("takes the short text into a story, and gives the full one back", () => {
    const story = after(change({ place: "story" }));
    expect(story.length).toBe("short");
    expect(postReducer(story, change({ place: "feed" })).length).toBe("full");
  });

  // covers: AC-H10
  it("leaves the length the visitor chose", () => {
    const chosen = after(
      change({ place: "story" }),
      change({ length: "short" }),
      change({ place: "x" }),
    );
    expect(chosen.length).toBe("short");
  });
});

describe("the words two texts share", () => {
  // covers: AC-H10
  it("pairs them in order", () => {
    expect(
      sharedWords(["a", "b", "c", "d"], ["b", "x", "d"]).map(([i]) => i),
    ).toEqual([1, 3]);
    expect(sharedWords(["a"], ["b"])).toEqual([]);
  });
});

describe("the letter boxes", () => {
  // covers: AC-H11
  it("gives each of the six messages one box, and uses all three", () => {
    expect(messageBoxes).toHaveLength(6);
    expect(new Set(messageBoxes)).toEqual(new Set(["us", "you", "hide"]));
  });
});
