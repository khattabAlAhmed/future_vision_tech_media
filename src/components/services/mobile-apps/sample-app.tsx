"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import type { Locale } from "@/lib/i18n/editions";
import type { MotionLevel } from "@/lib/motion/level";

import {
  takenSlots,
  type Booking,
  type SampleAction,
  type SampleState,
} from "./booking-state";
import type { PartName } from "./pictures";
import { Signal } from "./signal";
import {
  clockText,
  daysFrom,
  dayText,
  hasOpenTime,
  isOpen,
  openingTimes,
  phoneClock,
  slotAt,
  weekdayText,
} from "./slots";
import type { AppWords } from "./words";

/** What every screen of the app draws from. */
interface ScreenProps {
  state: SampleState;
  /** Null until the page runs: no screen before that shows a time. */
  now: number | null;
  locale: Locale;
  words: AppWords;
  parts: Readonly<Record<PartName, ReactNode>>;
  level: MotionLevel;
  act: (action: SampleAction) => void;
  /** The same, and the new screen's heading takes the focus. */
  go: (action: SampleAction) => void;
}

const Minutes = ({
  service,
  words,
}: {
  service: PartName;
  words: AppWords;
}) => (
  <span className="ma-minutes">
    <bdi>{words.services[service].minutes}</bdi> {words.minutes}
  </span>
);

function BookScreen({ words, parts, go }: ScreenProps) {
  return (
    <>
      <header className="ma-top">
        <h2 tabIndex={-1}>{words.name}</h2>
        <p>{words.pick}</p>
      </header>
      <ul className="ma-services">
        {(Object.keys(words.services) as PartName[]).map((service) => (
          <li key={service}>
            <button
              type="button"
              className="ma-service"
              onClick={() => go({ type: "pick", service })}
            >
              <span className="ma-service-name">
                {words.services[service].name}
              </span>
              <Minutes service={service} words={words} />
              {parts[service]}
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/** A mouse drags the row of days as a finger does. */
function dragRow(event: ReactPointerEvent<HTMLElement>) {
  if (event.pointerType !== "mouse") return;
  const row = event.currentTarget;
  const hand = new AbortController();
  let { clientX } = event;
  let way = 0;
  window.addEventListener(
    "pointermove",
    (move) => {
      way += Math.abs(move.clientX - clientX);
      row.scrollLeft -= move.clientX - clientX;
      clientX = move.clientX;
    },
    { signal: hand.signal },
  );
  const letGo = () => {
    hand.abort();
    if (way <= 6) return;
    // The press that ends a drag chooses no day.
    const drop = new AbortController();
    row.addEventListener(
      "click",
      (click) => {
        click.preventDefault();
        click.stopPropagation();
      },
      { capture: true, signal: drop.signal },
    );
    setTimeout(() => drop.abort());
  };
  for (const type of ["pointerup", "pointercancel"])
    window.addEventListener(type, letGo, { signal: hand.signal });
}

function TimeScreen({
  state,
  now,
  locale,
  words,
  parts,
  level,
  act,
  go,
}: ScreenProps) {
  const name = useId();
  if (now === null) return null;
  const { service, day, time } = state;
  const taken = takenSlots(state);
  return (
    <form
      className="ma-choose"
      onSubmit={(event) => {
        event.preventDefault();
        go({ type: "confirm", now: Date.now() });
      }}
    >
      <header className="ma-chosen">
        <button
          type="button"
          className="ma-back"
          aria-label={words.back}
          onClick={() => go({ type: "show", screen: "book" })}
        />
        <h2 tabIndex={-1}>{words.services[service].name}</h2>
        <Minutes service={service} words={words} />
        {parts[service]}
      </header>
      <fieldset>
        <legend>{words.day}</legend>
        <div className="ma-days" onPointerDown={dragRow}>
          {daysFrom(now).map((option, offset) => (
            <label key={option} className="ma-pick">
              <input
                type="radio"
                name={`${name}day`}
                checked={day === option}
                disabled={!hasOpenTime(option, now, taken)}
                onChange={(event) => {
                  act({ type: "day", day: option, now: Date.now() });
                  event.currentTarget.parentElement?.scrollIntoView({
                    inline: "nearest",
                    block: "nearest",
                    behavior: level === "full" ? "smooth" : "instant",
                  });
                }}
              />
              <span>
                {offset < 2
                  ? dayText(locale, option, now, words)
                  : weekdayText(locale, option)}
                <b>{new Date(option).getDate()}</b>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>{words.time}</legend>
        <div className="ma-times">
          {openingTimes.map((option) => (
            <label key={option} className="ma-pick">
              <input
                type="radio"
                name={`${name}time`}
                checked={time === option}
                disabled={
                  day !== null && !isOpen(slotAt(day, option), now, taken)
                }
                onChange={() => act({ type: "time", time: option })}
              />
              <span>
                <bdi>{clockText(locale, slotAt(day ?? now, option))}</bdi>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div className="ma-foot">
        <button className="ma-go" disabled={day === null || time === null}>
          {words.confirm}
        </button>
      </div>
    </form>
  );
}

function DoneScreen({ state, now, locale, words, parts, go }: ScreenProps) {
  const booking = state.bookings.find(({ id }) => id === state.last);
  if (!booking || now === null) return null;
  const isKept = booking.status === "wait";
  const said = isKept ? words.kept : words.done;
  const facts = [
    [words.service, words.services[booking.service].name],
    [words.day, dayText(locale, booking.slot, now, words)],
    [words.time, clockText(locale, booking.slot)],
  ] as const;
  return (
    <>
      <div className="ma-done-part">{parts[booking.service]}</div>
      <div className="ma-slip" data-kept={isKept || undefined}>
        <h2 tabIndex={-1}>{said.title}</h2>
        <p>{said.text}</p>
        <dl>
          {facts.map(([term, value]) => (
            <div key={term}>
              <dt>{term}</dt>
              <dd>
                <bdi>{value}</bdi>
              </dd>
            </div>
          ))}
        </dl>
        <button
          type="button"
          className="ma-go"
          onClick={() => go({ type: "show", screen: "mine" })}
        >
          {words.see}
        </button>
      </div>
    </>
  );
}

function MineScreen({
  state,
  now,
  locale,
  words,
  parts,
  level,
  act,
}: ScreenProps) {
  const root = useRef<HTMLDivElement>(null);

  const cancel = async (
    { id }: Booking,
    position: number,
    row: HTMLElement | null,
  ) => {
    if (row && level === "full") {
      const height = `${row.offsetHeight}px`;
      const end = { blockSize: 0, paddingBlock: 0, opacity: 0 };
      await row
        .animate([{ blockSize: height, opacity: 1 }, end], {
          duration: 220,
          easing: "ease-in-out",
          fill: "forwards",
        })
        // Stopped, because the page went away: the booking still goes.
        .finished.catch(() => {});
    }
    flushSync(() => act({ type: "cancel", id }));
    const rest = [
      ...(root.current?.querySelectorAll<HTMLElement>("button") ?? []),
    ];
    const next =
      rest[Math.min(position, rest.length - 1)] ??
      root.current?.querySelector<HTMLElement>("h2");
    next?.focus({ preventScroll: true });
  };

  return (
    <div ref={root}>
      <header className="ma-top">
        <h2 tabIndex={-1}>{words.tabs.mine}</h2>
      </header>
      {state.bookings.length === 0 || now === null ? (
        <p className="ma-none">{words.none}</p>
      ) : (
        <ul className="ma-mine">
          {state.bookings.map((booking, position) => (
            <li key={booking.id}>
              {parts[booking.service]}
              <h3>{words.services[booking.service].name}</h3>
              <p className="ma-when">
                {dayText(locale, booking.slot, now, words)}{" "}
                <bdi>{clockText(locale, booking.slot)}</bdi>
              </p>
              <p
                className="ma-status"
                data-got={booking.status !== "wait" || undefined}
                data-new={booking.id === state.fresh || undefined}
              >
                {booking.status === "wait" ? words.wait : words.got}
              </p>
              <button
                type="button"
                className="ma-cancel"
                onClick={(event) =>
                  void cancel(
                    booking,
                    position,
                    event.currentTarget.closest("li"),
                  )
                }
              >
                {words.cancel}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const screens = {
  book: BookScreen,
  time: TimeScreen,
  done: DoneScreen,
  mine: MineScreen,
} as const;

/** How long a message stays over the tabs, in milliseconds. */
const messageLength = 4200;

/** The app's message, in the full screen app only: the page says it too. */
function Toast({
  state,
  text,
  act,
}: Pick<ScreenProps, "state" | "act"> & { text: string }) {
  const { isTold, messages } = state;
  useEffect(() => {
    if (!isTold) return;
    const timer = setTimeout(() => act({ type: "hush" }), messageLength);
    return () => clearTimeout(timer);
  }, [isTold, messages, act]);
  return (
    <p role="status" className="ma-toast" data-on={isTold || undefined}>
      <span>{text}</span>
    </p>
  );
}

/**
 * The sample app (spec 0023.3, AC-M2 to AC-M5), drawn from the state the stage
 * holds: in the phone, and once more over the whole screen when asked. The
 * screen before stays for a moment, as it was, while the new one slides in.
 */
export function SampleApp({
  message,
  ...props
}: Omit<ScreenProps, "go"> & {
  /** Set in the full screen app: what it says over the tabs. */
  message?: string;
}) {
  const { state, words, level, now, act } = props;
  const root = useRef<HTMLDivElement>(null);
  const wantsFocus = useRef(false);
  const [shown, setShown] = useState<{
    now: SampleState;
    old: SampleState | null;
    hasMoved: boolean;
  }>({ now: state, old: null, hasMoved: false });
  if (shown.now !== state) {
    const isNewScreen = state.visit > shown.now.visit;
    setShown({
      now: state,
      old: isNewScreen ? (level === "full" ? shown.now : null) : shown.old,
      hasMoved: shown.hasMoved || isNewScreen,
    });
  }

  useLayoutEffect(() => {
    if (!wantsFocus.current) return;
    wantsFocus.current = false;
    root.current
      ?.querySelector<HTMLElement>(".ma-page:not([inert]) h2")
      ?.focus({ preventScroll: true });
  }, [state.visit]);

  const go = (action: SampleAction) => {
    wantsFocus.current = true;
    act(action);
  };
  const Now = screens[state.screen];
  const Old = shown.old ? screens[shown.old.screen] : null;
  const isWaiting = state.bookings.some(({ status }) => status === "wait");

  return (
    <div
      ref={root}
      role="group"
      aria-label={words.name}
      className="ma-app"
      data-cut={!state.isOnline || undefined}
    >
      <div aria-hidden="true" className="ma-phone-bar">
        <time>{now === null ? null : phoneClock(now)}</time>
        <i className="ma-lens" />
        <Signal />
      </div>
      <p className="ma-band">
        <span>{words.banner}</span>
      </p>
      <div className="ma-pages">
        <div
          key={state.visit}
          className="ma-page"
          data-screen={state.screen}
          data-way={shown.hasMoved ? state.way : undefined}
        >
          <Now {...props} go={go} />
        </div>
        {Old && shown.old ? (
          <div
            key={shown.old.visit}
            className="ma-page"
            data-screen={shown.old.screen}
            data-way={state.way}
            data-old=""
            inert
            onAnimationEnd={(event) => {
              if (event.target === event.currentTarget)
                setShown((before) => ({ ...before, old: null }));
            }}
          >
            <Old {...props} state={shown.old} go={go} />
          </div>
        ) : null}
      </div>
      {message === undefined ? null : (
        <Toast state={state} text={message} act={act} />
      )}
      <div className="ma-tabs">
        {(["book", "mine"] as const).map((tab) => {
          const isHere = (state.screen === "mine") === (tab === "mine");
          return (
            <button
              key={tab}
              type="button"
              aria-current={isHere ? "page" : undefined}
              onClick={() => act({ type: "show", screen: tab })}
            >
              <span>{words.tabs[tab]}</span>
              {tab === "mine" && state.bookings.length > 0 ? (
                <b data-wait={isWaiting || undefined}>
                  {state.bookings.length}
                </b>
              ) : null}
            </button>
          );
        })}
        <i aria-hidden="true" />
      </div>
    </div>
  );
}
