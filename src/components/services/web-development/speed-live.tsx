"use client";

import { useLayoutEffect, useState, type CSSProperties } from "react";

import { formatNumber } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/editions";

import {
  loadNumbers,
  type LoadedFile,
  type LoadedPage,
  type LoadNumbers,
} from "./load-numbers";
import type { SpeedWords } from "./words";

/** How long the browser may take to hand over the largest paint. */
const largestWait = 1500;

/**
 * Reads the browser's entries once the page has loaded. Nothing is sent. Before
 * the paint, because after a move inside the site there is nothing to wait for:
 * the line that says so must not push the page down a moment later.
 */
function useLoadNumbers() {
  const [numbers, setNumbers] = useState<
    (LoadNumbers & { isWaiting: boolean }) | null
  >(null);
  useLayoutEffect(() => {
    let largest: number | undefined;
    // It comes a moment after the load, and until then it is not missing.
    let isWaiting = typeof PerformanceObserver === "function";
    let patience: ReturnType<typeof setTimeout> | undefined;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const entriesOf = <T,>(type: string) =>
      performance.getEntriesByType(type) as unknown as T[];
    const read = () => {
      const hidden = performance
        .getEntriesByType("visibility-state")
        .find(({ name }) => name === "hidden");
      setNumbers({
        isWaiting: isWaiting && largest === undefined,
        ...loadNumbers({
          page: entriesOf<LoadedPage>("navigation")[0],
          files: entriesOf<LoadedFile>("resource"),
          firstPaint: performance.getEntriesByName("first-contentful-paint")[0]
            ?.startTime,
          largest,
          hiddenAt: hidden?.startTime,
          path: location.pathname,
        }),
      });
      patience ??= setTimeout(() => {
        isWaiting = false;
        read();
      }, largestWait);
    };
    // One moment later, when the browser has written the end of the load.
    const readSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(read);
    };

    // The browser itself stops counting at the visitor's first press.
    const observer = isWaiting
      ? new PerformanceObserver((list) => {
          largest = list.getEntries().at(-1)?.startTime ?? largest;
          if (document.readyState === "complete") readSoon();
        })
      : null;
    observer?.observe({ type: "largest-contentful-paint", buffered: true });
    if (document.readyState === "complete") read();
    else window.addEventListener("load", readSoon, { once: true });
    return () => {
      observer?.disconnect();
      clearTimeout(timer);
      clearTimeout(patience);
      window.removeEventListener("load", readSoon);
    };
  }, []);
  return numbers;
}

function Value({
  value,
  unit,
  missing,
}: {
  /** Undefined until it was read, null when there is none. */
  value: string | null | undefined;
  unit: string;
  missing: string;
}) {
  if (value === undefined) return "…";
  if (value === null) return <small>{missing}</small>;
  return (
    <>
      {value}
      <small>{unit}</small>
    </>
  );
}

const percent = (value: number) => `${value}%`;

/** The three numbers, and when each kind of file arrived (AC-W6). */
export function SpeedLive({
  locale,
  words,
}: {
  locale: Locale;
  words: Omit<SpeedWords, "title" | "text" | "reasons">;
}) {
  const numbers = useLoadNumbers();
  const kilobytes = numbers?.kilobytes;
  const values = [
    [words.firstText, numbers?.firstText, words.seconds],
    [
      words.largest,
      numbers?.isWaiting ? undefined : numbers?.largest,
      words.seconds,
    ],
    [
      words.files,
      typeof kilobytes === "number"
        ? formatNumber(locale, kilobytes)
        : kilobytes,
      words.kilobytes,
    ],
  ] as const;
  return (
    <div className="ws-loaded">
      <dl className="ws-numbers">
        {values.map(([name, value, unit]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd className="font-display font-bold">
              <Value value={value} unit={unit} missing={words.missing} />
            </dd>
          </div>
        ))}
      </dl>
      {numbers?.isOtherPage ? <p className="mt-6">{words.firstPage}</p> : null}
      <div aria-hidden="true" className="ws-chart">
        {numbers ? (
          <>
            {numbers.ticks.map(({ at, seconds, isExtra }) => (
              <span
                key={seconds}
                className="ws-tick"
                data-extra={isExtra || undefined}
                style={{ insetInlineStart: percent(at) }}
              >
                {seconds}
              </span>
            ))}
            <span
              className="ws-tick ws-tick-good text-ink"
              style={{ insetInlineStart: percent(numbers.goodAt) }}
            >
              <span>{words.goodLimit}</span>
              <span>2.5</span>
            </span>
            {numbers.bars.map(({ row, from, to }) => (
              <div
                key={row}
                className="ws-row"
                data-row={row}
                style={
                  {
                    "--from": percent(from),
                    "--to": percent(to),
                  } as CSSProperties
                }
              >
                <i />
                <span>{words.rows[row]}</span>
              </div>
            ))}
          </>
        ) : null}
      </div>
    </div>
  );
}
