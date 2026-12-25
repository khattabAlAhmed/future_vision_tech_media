import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

import { createPageState, headlineLimit } from "./page-state";
import { PageStateProvider, usePageState } from "./page-state-provider";

const titles = { ar: "تطوير المواقع", en: "Web development" };
const start = () => createPageState(titles);

describe("the editor", () => {
  // covers: AC-W5 (spec 0023.1)
  it("keeps a change as a draft until it is published", () => {
    const state = start();
    state.draftHeadline("en", "Sites that load fast");
    state.draftGround(2);
    expect(state.getSnapshot()).toMatchObject({
      published: { headline: titles, ground: 0 },
      draft: { headline: { en: "Sites that load fast" }, ground: 2 },
      isDirty: true,
      status: "draft",
    });

    state.publish();
    expect(state.getSnapshot()).toMatchObject({
      published: {
        headline: { ar: titles.ar, en: "Sites that load fast" },
        ground: 2,
      },
      isDirty: false,
      status: "done",
    });

    // The next change is a new draft, and taking it back is no change.
    state.draftGround(1);
    expect(state.getSnapshot().status).toBe("draft");
    state.draftGround(2);
    expect(state.getSnapshot().status).toBe("clean");
  });

  // covers: AC-W5
  it.each(["", "   "])("keeps the last headline over %j", (blank) => {
    const state = start();
    state.draftHeadline("ar", "عنوان جديد");
    state.publish();
    state.draftHeadline("ar", blank);
    // The field shows what was typed, and nothing waits to be published.
    expect(state.getSnapshot().draft.headline.ar).toBe(blank);
    expect(state.getSnapshot().isDirty).toBe(false);
    state.publish();
    expect(state.getSnapshot().published.headline.ar).toBe("عنوان جديد");
    expect(state.getSnapshot().draft.headline.ar).toBe("عنوان جديد");
  });

  // covers: AC-W5
  it("cuts a headline at the limit and trims it when published", () => {
    const state = start();
    state.draftHeadline("en", "a".repeat(headlineLimit + 10));
    state.publish();
    expect(state.getSnapshot().published.headline.en).toHaveLength(34);
    state.draftHeadline("en", "  Two words ");
    state.publish();
    expect(state.getSnapshot().published.headline.en).toBe("Two words");
  });
});

describe("the stage's dashboard layer", () => {
  it("shows a change at once and leaves nothing waiting", () => {
    const state = start();
    state.setHeadline("ar", "عنوان جديد");
    state.setGround(1);
    const { published, draft, isDirty } = state.getSnapshot();
    expect(published).toEqual({
      headline: { ...titles, ar: "عنوان جديد" },
      ground: 1,
    });
    expect(draft).toEqual(published);
    expect(isDirty).toBe(false);
  });

  it("does not publish what waits in the editor", () => {
    const state = start();
    state.draftHeadline("en", "A draft");
    state.setHeadline("ar", "عنوان جديد");
    expect(state.getSnapshot().published.headline.en).toBe(titles.en);
    expect(state.getSnapshot().isDirty).toBe(true);
  });

  // covers: AC-W5
  it("goes back to the settled headline when its field is emptied", () => {
    const state = start();
    for (const typed of ["New", "Ne", "N", ""]) state.setHeadline("en", typed);
    expect(state.getSnapshot().published.headline.en).toBe(titles.en);

    state.draftHeadline("en", "Published once");
    state.publish();
    for (const typed of ["P", " "]) state.setHeadline("en", typed);
    expect(state.getSnapshot().published.headline.en).toBe("Published once");
  });
});

describe("the store", () => {
  it("tells its listeners, and stops when they leave", () => {
    const state = start();
    const listener = vi.fn();
    const leave = state.subscribe(listener);
    state.draftGround(1);
    expect(listener).toHaveBeenCalledTimes(1);
    leave();
    state.publish();
    expect(listener).toHaveBeenCalledTimes(1);
  });

  // covers: AC-W5
  it("goes back to the real text", () => {
    const state = start();
    state.setHeadline("en", "Something else");
    state.draftGround(2);
    state.publish();
    state.reset();
    expect(state.getSnapshot()).toBe(state.getServerSnapshot());
    state.setHeadline("en", "");
    expect(state.getSnapshot().published.headline).toEqual(titles);
  });

  it("is a new one for each page", () => {
    const state = start();
    state.setHeadline("en", "Something else");
    expect(start().getSnapshot().published.headline).toEqual(titles);
  });

  // covers: AC-W1, AC-W5
  it("puts the real title in the server's HTML", () => {
    const Title = () => <h1>{usePageState().published.headline.ar}</h1>;
    expect(
      renderToStaticMarkup(
        <PageStateProvider titles={titles}>
          <Title />
        </PageStateProvider>,
      ),
    ).toBe(`<h1>${titles.ar}</h1>`);
  });
});
