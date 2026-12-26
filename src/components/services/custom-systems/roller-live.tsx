"use client";

import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";

import { useLevel, useMounted } from "@/components/motion/use-motion-level";
import type { Locale } from "@/lib/i18n/editions";

import { Iso } from "./parts";
import { createMill, startAt, type Mill } from "./roller-engine";
import { rowPlan, rowStates, tally } from "./rows";
import { whenSeen } from "./when-seen";
import type { SheetWords } from "./words";

const turnLines = Array.from({ length: 9 }, (_, i) => i);
const place = (at: number) => String(Math.round(at * 100));

/**
 * A hand that takes the roller needs no focus ring. `focusVisible` is newer
 * than the types of TypeScript 5.
 */
const quietly: FocusOptions & { focusVisible?: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

/** Down goes down, whatever a sideways control does with these keys. */
const keySteps: Readonly<Record<string, number>> = {
  ArrowDown: 0.05,
  ArrowUp: -0.05,
  PageDown: 0.2,
  PageUp: -0.2,
};

/**
 * The list as it came and the clean record over it, with the roller between
 * them. The server draws the record finished, so without code both tables
 * stand one under the other and the counts are the final ones.
 */
export function RollerLive({
  locale,
  words,
}: {
  locale: Locale;
  words: SheetWords;
}) {
  const ledger = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const millRef = useRef<Mill | null>(null);
  const hold = useRef<{ y: number; at: number } | null>(null);
  const [passed, setPassed] = useState(rowPlan.length);
  const isMounted = useMounted();
  const level = useLevel();

  useEffect(() => {
    const element = ledger.current;
    if (!element) return;
    const mill = createMill(
      element,
      { isFull: level === "full", isStill: level === "still" },
      setPassed,
    );
    millRef.current = mill;
    const sizes = new ResizeObserver(mill.draw);
    sizes.observe(element);
    return () => {
      sizes.disconnect();
      mill.stop();
      millRef.current = null;
    };
  }, [level]);

  // A picture in the styles has no lazy loading of its own.
  useEffect(() => {
    const element = ledger.current;
    if (!element) return;
    return whenSeen(element, { rootMargin: "800px 0px" }, () =>
      element.setAttribute("data-near", ""),
    );
  }, []);

  // Coming back to the page is a new view, so the roller goes back up.
  useEffect(() => {
    const element = ledger.current;
    const input = range.current;
    return () => {
      element?.style.removeProperty("--cs-at");
      if (input) input.value = place(startAt);
    };
  }, []);

  function rollTo(at: number) {
    const mill = millRef.current;
    if (!mill) return;
    mill.rollTo(at);
    if (range.current) range.current.value = place(mill.goal());
  }
  function onDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0 || !millRef.current) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    hold.current = { y: event.clientY, at: millRef.current.goal() };
    range.current?.focus(quietly);
  }
  function onMove({ clientY }: PointerEvent) {
    const from = hold.current;
    const mill = millRef.current;
    if (from && mill) rollTo(from.at + (clientY - from.y) / mill.travel());
  }
  const onUp = () => {
    hold.current = null;
  };
  function onKey(event: KeyboardEvent) {
    const by = keySteps[event.key];
    if (by === undefined || !millRef.current) return;
    event.preventDefault();
    rollTo(millRef.current.goal() + by);
  }

  const heads = words.columns.map((name) => (
    <span key={name} role="columnheader">
      {name}
    </span>
  ));
  const file = (
    <p className="cs-file" aria-hidden="true">
      <bdi>{words.file}</bdi>
    </p>
  );
  const cell = (text: string, column: number, isGap = false) => (
    <span
      key={column}
      role="cell"
      data-column={column}
      data-gap={isGap || undefined}
    >
      {column === 1 && /\d/.test(text) ? (
        <bdi dir="ltr">{text}</bdi>
      ) : (
        <Iso text={text} locale={locale} />
      )}
    </span>
  );
  const counts = tally(passed);
  const said =
    passed === 0 ? "start" : passed === rowPlan.length ? "done" : "part";

  return (
    <>
      <div ref={ledger} className="cs-ledger">
        <div className="cs-raw" role="table" aria-label={words.file}>
          {file}
          <div className="cs-hd" role="row">
            {heads}
          </div>
          {words.rows.map(({ raw }, i) => (
            <div key={i} className="cs-row" role="row">
              {raw.map((text, column) => cell(text, column))}
            </div>
          ))}
        </div>
        <div className="cs-clean">
          <div className="cs-page" role="table" aria-label={words.record}>
            {file}
            <div className="cs-hd" role="row">
              {heads}
            </div>
            {words.rows.map(({ clean }, i) => {
              const { state, gaps } = rowPlan[i] ?? { state: "ok", gaps: [] };
              return (
                <div
                  key={i}
                  className="cs-row"
                  role="row"
                  data-state={state}
                  data-in={i < passed || undefined}
                >
                  <div className="cs-cells" role="presentation">
                    {clean.map((text, column) =>
                      cell(text, column, gaps.includes(column)),
                    )}
                  </div>
                  <span role="cell" className="cs-state">
                    {words.states[state]}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
        <div
          className="cs-roller"
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <i className="cs-barrel" />
          <i className="cs-turn" aria-hidden="true">
            {turnLines.map((line) => (
              <b key={line} />
            ))}
          </i>
          <input
            ref={range}
            type="range"
            min="0"
            max="100"
            defaultValue={place(startAt)}
            autoComplete="off"
            aria-label={words.drag}
            onKeyDown={onKey}
            onChange={(event) =>
              rollTo(Number(event.currentTarget.value) / 100)
            }
          />
        </div>
      </div>
      <div className="cs-record">
        <h3>{words.record}</h3>
        <ul>
          {rowStates.map((state) => (
            <li key={state} data-state={state}>
              <b key={counts[state]}>{counts[state]}</b>{" "}
              <span>{words.tally[state]}</span>
            </li>
          ))}
        </ul>
      </div>
      <p
        className="cs-tally"
        role={isMounted ? "status" : undefined}
        aria-live={isMounted ? "polite" : undefined}
      >
        <Iso text={words.say[said]} locale={locale} />
      </p>
    </>
  );
}
