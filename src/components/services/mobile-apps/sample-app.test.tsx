import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import {
  firstState,
  sampleReducer,
  type SampleAction,
  type SampleState,
} from "./booking-state";
import { SampleApp } from "./sample-app";
import { dayFrom } from "./slots";
import { appsWords } from "./words";

// Each screen of the sample app, drawn from a state (spec 0023.3).

const now = new Date(2026, 11, 26, 13, 0).getTime();
const words = appsWords.en.stage.app;
const draw = (state: SampleState, at: number | null = now) =>
  renderToStaticMarkup(
    <SampleApp
      state={state}
      now={at}
      locale="en"
      words={words}
      parts={{ oil: null, tire: null, battery: null }}
      level="still"
      act={() => {}}
    />,
  );
const run = (...actions: SampleAction[]) =>
  actions.reduce(sampleReducer, firstState);
const booking = (day: number): SampleAction[] => [
  { type: "pick", service: "tire" },
  { type: "day", day, now },
  { type: "time", time: 16 },
];
const count = (html: string, part: string) => html.split(part).length - 1;

describe("the sample app", () => {
  // covers: AC-M2 (spec 0023.3)
  it("offers six days and closes the times that have passed", () => {
    const html = draw(run(...booking(dayFrom(now, 0))));
    expect(count(html, 'type="radio"')).toBe(12);
    // 9:00, 10:30 and noon are over at one o'clock.
    expect(count(html, "disabled")).toBe(3);
    expect(html).toContain("Today<b>26</b>");
  });

  // covers: AC-M2
  it("lets nobody confirm before a day and a time are chosen", () => {
    const html = draw(run({ type: "pick", service: "oil" }));
    expect(html).toMatch(/class="ma-go" disabled=""/);
  });

  // covers: AC-M3
  it("says when a booking is only on the phone", () => {
    const html = draw(
      run({ type: "connect", isOnline: false }, ...booking(dayFrom(now, 1)), {
        type: "confirm",
        now,
      }),
    );
    expect(html).toContain(words.kept.title);
    expect(html).toContain("data-kept");
    expect(html).toContain("Tomorrow");
  });

  // covers: AC-M4
  it("lists every booking with what became of it", () => {
    const html = draw(
      run(
        ...booking(dayFrom(now, 1)),
        { type: "confirm", now },
        { type: "arrive", id: 1 },
        { type: "connect", isOnline: false },
        ...booking(dayFrom(now, 2)),
        { type: "confirm", now },
        { type: "show", screen: "mine" },
      ),
    );
    expect(html.indexOf(words.wait)).toBeGreaterThan(-1);
    expect(html.indexOf(words.wait)).toBeLessThan(html.indexOf(words.got));
    expect(count(html, words.cancel)).toBe(2);
  });

  // covers: AC-M1
  it("shows no time before the page runs", () => {
    expect(draw(firstState, null)).toContain("<time></time>");
  });
});
