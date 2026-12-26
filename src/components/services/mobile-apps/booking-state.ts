import type { PartName } from "./pictures";
import { isOpen, slotAt } from "./slots";

// Everything the visitor does in the sample app (spec 0023.3, AC-M2 to
// AC-M4), as one reducer. The phone on the stage and the full screen app draw
// the same state. Nothing here is sent or saved. A booking that is on its way
// waits for `arrive`, which the stage sends when the light reaches the lamp.

export type Screen = "book" | "time" | "done" | "mine";

/** On its way, kept on the phone, or received by the center. */
export type BookingStatus = "air" | "wait" | "got";

export interface Booking {
  id: number;
  service: PartName;
  /** The moment of the appointment. */
  slot: number;
  status: BookingStatus;
}

/** The keys of the messages in the words. */
export type Message = "start" | "sent" | "cut" | "kept" | "back" | "idle";

export interface SampleState {
  isOnline: boolean;
  screen: Screen;
  /** Counts the screens shown, so the same one twice is still a new one. */
  visit: number;
  /** Forward in the reading direction, or back. */
  way: 1 | -1;
  service: PartName;
  day: number | null;
  time: number | null;
  /** On the phone, the newest first. */
  bookings: readonly Booking[];
  /** At the center, in the order they came. */
  center: readonly Booking[];
  /** Cancelled while cut off: the center hears of it with the internet. */
  recalled: readonly number[];
  /** The booking the `done` screen is about. */
  last: number | null;
  /** The one that arrived last since the internet was on. */
  fresh: number | null;
  /** How many have arrived, and how many bookings were ever made. */
  arrived: number;
  made: number;
  message: Message;
  /** Counts the messages, and whether the last one is still on show. */
  messages: number;
  isTold: boolean;
}

export type SampleAction =
  | { type: "pick"; service: PartName }
  | { type: "show"; screen: "book" | "mine" }
  | { type: "day"; day: number; now: number }
  | { type: "time"; time: number }
  | { type: "confirm"; now: number }
  | { type: "arrive"; id: number }
  | { type: "cancel"; id: number }
  | { type: "connect"; isOnline: boolean }
  | { type: "hush" }
  | { type: "reset" };

export const firstState: SampleState = {
  isOnline: true,
  screen: "book",
  visit: 0,
  way: 1,
  service: "oil",
  day: null,
  time: null,
  bookings: [],
  center: [],
  recalled: [],
  last: null,
  fresh: null,
  arrived: 0,
  made: 0,
  message: "start",
  messages: 0,
  isTold: false,
};

export const takenSlots = ({ bookings }: SampleState): number[] =>
  bookings.map(({ slot }) => slot);

/** The oldest booking the center has not received, or none while cut off. */
export const nextToSend = (state: SampleState): Booking | undefined =>
  state.isOnline
    ? state.bookings.findLast(({ status }) => status !== "got")
    : undefined;

const go = (
  state: SampleState,
  screen: Screen,
  way: 1 | -1 = 1,
): SampleState => ({
  ...state,
  screen,
  way,
  visit: state.visit + 1,
  isTold: false,
});

const tell = (state: SampleState, message: Message): SampleState => ({
  ...state,
  message,
  messages: state.messages + 1,
  isTold: true,
});

function confirm(state: SampleState, now: number): SampleState {
  if (state.screen !== "time") return state;
  if (state.day === null || state.time === null) return state;
  const slot = slotAt(state.day, state.time);
  if (!isOpen(slot, now, takenSlots(state))) return { ...state, time: null };
  const id = state.made + 1;
  const status = state.isOnline ? "air" : "wait";
  const next: SampleState = {
    ...go(state, "done"),
    bookings: [{ id, service: state.service, slot, status }, ...state.bookings],
    day: null,
    time: null,
    last: id,
    made: id,
  };
  return state.isOnline ? next : tell(next, "kept");
}

function arrive(state: SampleState, id: number): SampleState {
  const booking = nextToSend(state);
  if (booking?.id !== id) return state;
  const received: Booking = { ...booking, status: "got" };
  const next: SampleState = {
    ...state,
    bookings: state.bookings.map((one) => (one.id === id ? received : one)),
    center: [...state.center, received],
    fresh: id,
    arrived: state.arrived + 1,
  };
  if (booking.status === "air") return tell(next, "sent");
  const isMoreWaiting = next.bookings.some(({ status }) => status === "wait");
  return isMoreWaiting ? next : tell(next, "back");
}

function cancel(state: SampleState, id: number): SampleState {
  if (!state.bookings.some((booking) => booking.id === id)) return state;
  const isReceived = state.center.some((booking) => booking.id === id);
  const next: SampleState = {
    ...state,
    bookings: state.bookings.filter((booking) => booking.id !== id),
    center: state.isOnline
      ? state.center.filter((booking) => booking.id !== id)
      : state.center,
    recalled:
      isReceived && !state.isOnline ? [...state.recalled, id] : state.recalled,
  };
  return tell(next, state.isOnline ? "start" : "cut");
}

function connect(state: SampleState, isOnline: boolean): SampleState {
  if (isOnline === state.isOnline) return state;
  if (isOnline) {
    return tell(
      {
        ...state,
        isOnline,
        center: state.center.filter(({ id }) => !state.recalled.includes(id)),
        recalled: [],
        fresh: null,
      },
      "idle",
    );
  }
  // What was on its way never arrived, so the phone still has it.
  const bookings = state.bookings.map((booking) =>
    booking.status === "air"
      ? { ...booking, status: "wait" as const }
      : booking,
  );
  return tell({ ...state, isOnline, bookings, fresh: null }, "cut");
}

export function sampleReducer(
  state: SampleState,
  action: SampleAction,
): SampleState {
  switch (action.type) {
    case "pick":
      return {
        ...go(state, "time"),
        service: action.service,
        day: null,
        time: null,
      };
    case "show":
      return action.screen === state.screen
        ? state
        : go(state, action.screen, action.screen === "mine" ? 1 : -1);
    case "day": {
      const { day, now } = action;
      const isStillOpen =
        state.time !== null &&
        isOpen(slotAt(day, state.time), now, takenSlots(state));
      return { ...state, day, time: isStillOpen ? state.time : null };
    }
    case "time":
      return { ...state, time: action.time };
    case "confirm":
      return confirm(state, action.now);
    case "arrive":
      return arrive(state, action.id);
    case "cancel":
      return cancel(state, action.id);
    case "connect":
      return connect(state, action.isOnline);
    case "hush":
      return state.isTold ? { ...state, isTold: false } : state;
    case "reset":
      return firstState;
  }
}
