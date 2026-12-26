import { describe, expect, it } from "vitest";

import {
  firstState,
  nextToSend,
  sampleReducer,
  type SampleAction,
  type SampleState,
} from "./booking-state";
import type { PartName } from "./pictures";
import { dayFrom, slotAt } from "./slots";

const now = new Date(2026, 11, 26, 11, 0).getTime();
const tomorrow = dayFrom(now, 1);

const run = (state: SampleState, ...actions: SampleAction[]) =>
  actions.reduce(sampleReducer, state);
const book = (
  state: SampleState,
  time: number,
  service: PartName = "oil",
  day = tomorrow,
) =>
  run(
    state,
    { type: "pick", service },
    { type: "day", day, now },
    { type: "time", time },
    { type: "confirm", now },
  );
const cut: SampleAction = { type: "connect", isOnline: false };
const join: SampleAction = { type: "connect", isOnline: true };

/** Lets everything arrive that can, one at a time, as the stage does. */
const deliver = (state: SampleState): SampleState => {
  const next = nextToSend(state);
  return next ? deliver(run(state, { type: "arrive", id: next.id })) : state;
};
const idsAtCenter = (state: SampleState) => state.center.map(({ id }) => id);
const statuses = (state: SampleState) =>
  state.bookings.map(({ status }) => status);

describe("booking while connected", () => {
  // covers: AC-M2 (spec 0023.3)
  it("goes from the service to the time to the booking, which then arrives", () => {
    const sent = book(firstState, 10.5, "tire");
    expect(sent).toMatchObject({ screen: "done", last: 1, center: [] });
    expect(sent.bookings).toEqual([
      { id: 1, service: "tire", slot: slotAt(tomorrow, 10.5), status: "air" },
    ]);
    const received = deliver(sent);
    expect(statuses(received)).toEqual(["got"]);
    expect(idsAtCenter(received)).toEqual([1]);
    expect(received.message).toBe("sent");
  });

  // covers: AC-M2
  it("takes no time that has passed or is already booked", () => {
    const today = dayFrom(now, 0);
    expect(book(firstState, 9, "oil", today).bookings).toEqual([]);
    const once = book(firstState, 9);
    const twice = book(once, 9, "tire");
    expect(twice).toMatchObject({ screen: "time", time: null });
    expect(twice.bookings).toHaveLength(1);
  });

  // covers: AC-M2
  it("needs both a day and a time", () => {
    const picked = run(firstState, { type: "pick", service: "oil" });
    expect(run(picked, { type: "confirm", now })).toBe(picked);
    const withTime = run(picked, { type: "time", time: 9 });
    expect(run(withTime, { type: "confirm", now })).toBe(withTime);
  });

  // covers: AC-M2
  it("lets go of a time the newly chosen day does not have", () => {
    const today = dayFrom(now, 0);
    const chosen = run(
      firstState,
      { type: "pick", service: "oil" },
      { type: "time", time: 9 },
      { type: "day", day: tomorrow, now },
    );
    expect(chosen.time).toBe(9);
    expect(run(chosen, { type: "day", day: today, now }).time).toBeNull();
  });
});

describe("booking while cut off", () => {
  // covers: AC-M3
  it("keeps the booking on the phone, and nothing reaches the center", () => {
    const kept = book(run(firstState, cut), 9);
    expect(kept).toMatchObject({ screen: "done", message: "kept" });
    expect(statuses(kept)).toEqual(["wait"]);
    expect(nextToSend(kept)).toBeUndefined();
    expect(run(kept, { type: "arrive", id: 1 })).toBe(kept);
  });

  // covers: AC-M3
  it("sends what waited once each and in order when the internet is back", () => {
    const kept = book(book(book(run(firstState, cut), 9), 12), 14);
    const back = run(kept, join);
    expect(back.message).toBe("idle");
    expect(back.center).toEqual([]);
    const first = run(back, { type: "arrive", id: 1 });
    expect(statuses(first)).toEqual(["wait", "wait", "got"]);
    expect(first.message).toBe("idle");
    // Again, and out of turn: neither changes anything.
    expect(run(first, { type: "arrive", id: 1 })).toBe(first);
    expect(run(first, { type: "arrive", id: 3 })).toBe(first);
    const all = deliver(first);
    expect(idsAtCenter(all)).toEqual([1, 2, 3]);
    expect(all).toMatchObject({ message: "back", arrived: 3 });
  });

  // covers: AC-M3
  it("keeps what was on its way when the wire was cut", () => {
    const lost = run(book(firstState, 9), cut);
    expect(statuses(lost)).toEqual(["wait"]);
    expect(run(lost, { type: "arrive", id: 1 })).toBe(lost);
    expect(idsAtCenter(deliver(run(lost, join)))).toEqual([1]);
  });

  // covers: AC-M3
  it("changes nothing when the switch already stands there", () => {
    expect(run(firstState, join)).toBe(firstState);
  });
});

describe("cancelling", () => {
  const cancel = (id: number): SampleAction => ({ type: "cancel", id });

  // covers: AC-M4
  it("takes a received booking from the phone and the center", () => {
    const state = run(deliver(book(firstState, 9)), cancel(1));
    expect(state).toMatchObject({ bookings: [], center: [], message: "start" });
  });

  // covers: AC-M4
  it("while cut off, tells the center only when the internet is back", () => {
    const state = run(deliver(book(firstState, 9)), cut, cancel(1));
    expect(state.bookings).toEqual([]);
    expect(idsAtCenter(state)).toEqual([1]);
    expect(run(state, join).center).toEqual([]);
  });

  // covers: AC-M4
  it("of a waiting booking means it is never sent", () => {
    const kept = book(book(run(firstState, cut), 9), 12);
    const state = deliver(run(kept, cancel(1), join));
    expect(idsAtCenter(state)).toEqual([2]);
  });

  // covers: AC-M4
  it("of a booking on its way stops it", () => {
    const state = run(book(firstState, 9), cancel(1));
    expect(nextToSend(state)).toBeUndefined();
    expect(run(state, { type: "arrive", id: 1 })).toBe(state);
  });

  // covers: AC-M2, AC-M4
  it("opens the time again, and an unknown booking changes nothing", () => {
    const state = run(book(firstState, 9), cancel(1));
    expect(book(state, 9).bookings).toHaveLength(1);
    expect(run(state, cancel(7))).toBe(state);
  });
});

describe("the screens", () => {
  it("know which way they move, and hide the last message", () => {
    const kept = book(run(firstState, cut), 9);
    expect(kept.isTold).toBe(true);
    const mine = run(kept, { type: "show", screen: "mine" });
    expect(mine).toMatchObject({ way: 1, isTold: false, visit: 3 });
    const again = run(mine, { type: "show", screen: "book" });
    expect(again).toMatchObject({ way: -1, screen: "book" });
    expect(run(again, { type: "show", screen: "book" })).toBe(again);
  });

  // covers: AC-M6
  it("start again after a reset", () => {
    const state = deliver(book(run(firstState, cut), 9));
    expect(run(state, { type: "reset" })).toBe(firstState);
  });
});
