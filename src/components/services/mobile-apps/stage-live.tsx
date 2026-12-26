"use client";

import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { useLevel } from "@/components/motion/use-motion-level";
import { whenIdleAfterLoad } from "@/components/motion/when-idle";
import type { Locale } from "@/lib/i18n/editions";

import { useAwake, useNow } from "./awake";
import { firstState, nextToSend, sampleReducer } from "./booking-state";
import { Phone } from "./phone";
import type { PartName } from "./pictures";
import { SampleApp } from "./sample-app";
import { clockText, dayText } from "./slots";
import { startWire, type WireEngine } from "./wire-engine";
import type { StageWords } from "./words";

/** Before the first waiting booking is sent, and between two of them. */
const pauses = { first: 900, next: 160 };
/** The center's sheet holds this many, or it would cover the lamp. */
const sheetLength = 3;

function Switch({
  name,
  isOn,
  onPress,
}: {
  name: string;
  isOn: boolean;
  onPress: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      aria-label={name}
      className="ma-switch"
      onClick={onPress}
    >
      <i className="ma-slot" />
      <i className="ma-knob" />
    </button>
  );
}

export interface StageLiveProps {
  locale: Locale;
  words: Omit<StageWords, "path" | "quote">;
  /** The breadcrumb, the title, the summary and the quote button. */
  intro: ReactNode;
  /** The pictures, each from the server. */
  phone: ReactNode;
  parts: Readonly<Record<PartName, ReactNode>>;
  garage: { lit: ReactNode; off: ReactNode; places: CSSProperties };
}

/**
 * The first screen (spec 0023.3, AC-M1 to AC-M6). The markup is the finished
 * stage with the light on. What the visitor does is in booking-state.ts, and
 * wire-engine.ts moves the wire.
 */
export function StageLive({
  locale,
  words,
  intro,
  phone,
  parts,
  garage,
}: StageLiveProps) {
  const root = useRef<HTMLElement>(null);
  const wire = useRef<WireEngine | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [state, act] = useReducer(sampleReducer, firstState);
  const [isFull, setFull] = useState(false);
  const [isLoaded, setLoaded] = useState(false);
  const isAwake = useAwake(root);
  const now = useNow(isAwake);
  const level = useLevel();
  const { isOnline } = state;

  // Next.js keeps a page it leaves, hidden, with its state. Coming back is a
  // new page view, so the sample starts again.
  useLayoutEffect(() => {
    const box = dialog.current;
    return () => {
      act({ type: "reset" });
      setFull(false);
      box?.close();
    };
  }, []);

  // The dark garage is there before the switch is touched, but it does not
  // hold up the page.
  useEffect(() => whenIdleAfterLoad(() => setLoaded(true)), []);

  useEffect(() => {
    const follow = () =>
      act({ type: "connect", isOnline: navigator.onLine !== false });
    if (navigator.onLine === false) follow();
    window.addEventListener("online", follow);
    window.addEventListener("offline", follow);
    return () => {
      window.removeEventListener("online", follow);
      window.removeEventListener("offline", follow);
    };
  }, []);

  useEffect(() => {
    if (!root.current) return;
    const engine = startWire(root.current);
    wire.current = engine;
    return () => {
      engine.stop();
      wire.current = null;
    };
  }, []);
  useEffect(() => wire.current?.setLevel(level), [level]);
  useEffect(() => wire.current?.setAwake(isAwake), [isAwake]);
  useEffect(() => wire.current?.setJoined(isOnline), [isOnline]);

  // One booking at a time goes to the center, the oldest first. A cut or a
  // cancelled booking makes another one the next, which stops the light.
  const next = nextToSend(state);
  const nextId = next?.id;
  const isKept = next?.status === "wait";
  const isFirst = state.fresh === null;
  useEffect(() => {
    if (nextId === undefined) return;
    const pause = isKept ? (isFirst ? pauses.first : pauses.next) : 0;
    return wire.current?.send(pause, () => act({ type: "arrive", id: nextId }));
  }, [nextId, isKept, isFirst]);

  const turn = () => act({ type: "connect", isOnline: !isOnline });
  const open = () => {
    const box = dialog.current;
    const glass = root.current?.querySelector(".ma-glass");
    if (!box || !glass) return;
    const { top, bottom, left, right } = glass.getBoundingClientRect();
    flushSync(() => {
      act({ type: "hush" });
      setFull(true);
    });
    box.showModal();
    box.querySelector("h2")?.focus({ preventScroll: true });
    if (level === "still") return;
    const from = `inset(${top}px ${innerWidth - right}px ${innerHeight - bottom}px ${left}px round 34px)`;
    box.animate(
      level === "full"
        ? { clipPath: [from, "inset(0 round 0)"] }
        : { opacity: [0, 1] },
      { duration: 380, easing: "cubic-bezier(.3,.8,.25,1)" },
    );
  };

  const app = { state, now, locale, words: words.app, parts, level, act };
  const net = (
    <p>
      <span>{words.internet}</span> <b>{isOnline ? words.on : words.off}</b>
    </p>
  );
  const arrivals = state.center.slice(-sheetLength);

  return (
    <section
      ref={root}
      aria-labelledby="service-title"
      className="ma-stage"
      data-tone={isOnline ? undefined : "dark"}
      data-night={isOnline ? undefined : isAwake ? "seen" : ""}
      data-dawn={state.message === "idle" || undefined}
    >
      <div className="ma-words">{intro}</div>
      <div className="ma-scene">
        <div aria-hidden="true" className="ma-garage" style={garage.places}>
          <div className="ma-turned">
            {isLoaded || !isOnline ? (
              <>
                <i className="ma-off">{garage.off}</i>
                <i className="ma-cast">{garage.off}</i>
              </>
            ) : null}
            <i className="ma-lit">{garage.lit}</i>
            <i
              key={`door${state.arrived}`}
              className="ma-door"
              data-hit={state.arrived > 0 || undefined}
            />
            <i
              key={`lamp${state.arrived}`}
              className="ma-lamp"
              data-hit={state.arrived > 0 || undefined}
            />
          </div>
        </div>
        <svg aria-hidden="true" className="ma-wire">
          {/* The dark garage is drawn on the dark theme's ground. This brings
              that ground down to the night's and leaves the light in it. */}
          <filter id="ma-dusk" colorInterpolationFilters="sRGB">
            <feColorMatrix values="1.4 0 0 0 -.048 0 1.4 0 0 -.111 0 0 1.4 0 -.109 0 0 0 1 0" />
          </filter>
          <path className="ma-wire-line ma-wire-edge" />
          <path className="ma-wire-line" />
          <path className="ma-wire-tail" />
          <circle className="ma-bead" r="7" />
        </svg>
        <i aria-hidden="true" className="ma-plug" />
        <i aria-hidden="true" className="ma-floor" />
        <Phone picture={phone}>
          <SampleApp {...app} />
        </Phone>
      </div>

      <div className="ma-controls">
        <p className="ma-try">{words.try}</p>
        <button ref={opener} type="button" className="ma-open" onClick={open}>
          {words.open}
        </button>
        <div className="ma-net">
          <Switch name={words.internet} isOn={isOnline} onPress={turn} />
          {net}
        </div>
        <p role="status" className="ma-say">
          {words.messages[state.message]}
        </p>
        <p className="ma-note">{words.note}</p>
      </div>

      <div className="ma-sheet">
        <h2>{words.center.title}</h2>
        {now === null ? null : (
          <ul>
            {arrivals.map(({ id, service, slot }) => (
              <li key={id} data-new={id === state.fresh || undefined}>
                <b>{words.app.services[service].name}</b>
                <span>{dayText(locale, slot, now, words.app, "short")}</span>
                <span>
                  <bdi>{clockText(locale, slot)}</bdi>
                </span>
              </li>
            ))}
          </ul>
        )}
        {isOnline && arrivals.length > 0 ? null : (
          <p>{isOnline ? words.center.empty : words.center.off}</p>
        )}
      </div>

      <dialog
        ref={dialog}
        aria-label={words.app.name}
        className="ma-full"
        data-cut={!isOnline || undefined}
        onClose={() => {
          setFull(false);
          opener.current?.focus({ preventScroll: true });
        }}
      >
        {isFull ? (
          <>
            <div className="ma-bar">
              {net}
              <Switch name={words.internet} isOn={isOnline} onPress={turn} />
              <button
                type="button"
                className="ma-close"
                onClick={() => dialog.current?.close()}
              >
                {words.close}
              </button>
            </div>
            <div className="ma-hold">
              <SampleApp {...app} message={words.messages[state.message]} />
            </div>
          </>
        ) : null}
      </dialog>
    </section>
  );
}
