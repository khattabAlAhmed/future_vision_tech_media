"use client";

import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { useLevel } from "@/components/motion/use-motion-level";
import { cn } from "@/lib/cn";
import type { Locale } from "@/lib/i18n/editions";

export interface PickerCity {
  id: string;
  name: string;
  timeZone: string;
  /** Set on the city site settings names as the studio's. */
  note?: string;
}

const MINUTE = 60_000;

function subscribeMinute(listener: () => void) {
  const timer = setInterval(listener, MINUTE);
  return () => clearInterval(timer);
}

/** The current minute, or null on the server, so cached HTML holds no time. */
const useMinute = () =>
  useSyncExternalStore(
    subscribeMinute,
    () => Math.floor(Date.now() / MINUTE),
    () => null,
  );

const timeIn = (minute: number, timeZone: string, locale: Locale) =>
  new Intl.DateTimeFormat(locale === "ar" ? "ar-u-nu-latn" : "en", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
    timeZone,
  }).format(minute * MINUTE);

// The list's marks on a 12 grid: a stud, and the eye it opens into.
const SHUT = "M3.5 6A2.5 2.5 0 1 1 8.5 6A2.5 2.5 0 1 1 3.5 6Z";
const OPEN =
  "M0 6A6 6 0 1 1 12 6A6 6 0 1 1 0 6ZM1.8 6A4.2 4.2 0 1 0 10.2 6A4.2 4.2 0 1 0 1.8 6ZM3.6 6A2.4 2.4 0 1 1 8.4 6A2.4 2.4 0 1 1 3.6 6Z";

/** How near a pin a click counts, in the map's own units. */
const REACH = 44;

/**
 * The map's one island (spec 0020.3, AC-M4): the city list is the real
 * control, and the server drawn map beside it follows. It only writes
 * attributes on the map, as ArtTrigger does; it never renders the drawing.
 */
export function CityPicker({
  cities,
  locale,
  words,
  heading,
  intro,
  map,
}: {
  /** The main city first: it starts pressed. */
  cities: readonly PickerCity[];
  locale: Locale;
  words: { cities: string; localTime: string };
  heading: ReactNode;
  intro: ReactNode;
  map: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const level = useLevel();
  const minute = useMinute();
  const [pressed, setPressed] = useState(cities[0]?.id);
  const [preview, setPreview] = useState<string | null>(null);
  const [announced, setAnnounced] = useState("");
  const city = cities.find((item) => item.id === pressed) ?? cities[0];

  const press = (id: string) => {
    const next = cities.find((item) => item.id === id);
    if (!next) return;
    setPressed(id);
    const now = timeIn(Math.floor(Date.now() / MINUTE), next.timeZone, locale);
    setAnnounced(`${next.name}. ${words.localTime} ${now}`);
  };

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    for (const pin of root.querySelectorAll<SVGGElement>("[data-city]")) {
      const on = pin.dataset.city === pressed;
      pin.toggleAttribute("data-on", on);
      pin.toggleAttribute("data-preview", pin.dataset.city === preview);
      const ring = root.querySelector<SVGGElement>(".map-highlight");
      if (on && ring) {
        ring.style.transform = `translate(${pin.dataset.x}px, ${pin.dataset.y}px) scale(${pin.dataset.ring})`;
      }
    }
  }, [pressed, preview]);

  // A click near a pin presses its city: a mouse convenience at full only.
  const pickFromMap = (event: React.MouseEvent) => {
    const svg = ref.current?.querySelector<SVGSVGElement>("svg[data-art]");
    if (
      !svg ||
      level !== "full" ||
      !matchMedia("(hover: hover) and (pointer: fine)").matches
    ) {
      return;
    }
    const box = svg.getBoundingClientRect();
    const scale = svg.viewBox.baseVal.width / box.width;
    const x = (event.clientX - box.x) * scale;
    const y = (event.clientY - box.y) * scale;
    const [nearest] = [...svg.querySelectorAll<SVGGElement>("[data-city]")]
      .map((pin) => ({
        id: pin.dataset.city,
        away: Math.hypot(Number(pin.dataset.x) - x, Number(pin.dataset.y) - y),
      }))
      .sort((a, b) => a.away - b.away);
    if (nearest?.id && nearest.away <= REACH) press(nearest.id);
  };

  if (!city) return null;
  // Side by side needs a wide screen and a column wide enough in rem: at 200%
  // text the twelve column grid's gaps alone are wider than a laptop.
  return (
    <div ref={ref} className="@container/map">
      <div className="grid gap-10 lg:@min-[50rem]/map:grid-cols-12 lg:@min-[50rem]/map:grid-rows-[auto_1fr] lg:@min-[50rem]/map:gap-x-16">
        <div className="min-w-0 lg:@min-[50rem]/map:col-span-5">{heading}</div>
        <div
          onClick={pickFromMap}
          className="min-w-0 self-center lg:@min-[50rem]/map:col-span-7 lg:@min-[50rem]/map:col-start-6 lg:@min-[50rem]/map:row-span-2 lg:@min-[50rem]/map:row-start-1"
        >
          {map}
        </div>
        <div className="flex min-w-0 flex-col gap-8 lg:@min-[50rem]/map:col-span-5">
          <div data-city-readout={city.id} className="flex flex-col gap-3">
            <p className="font-display text-heading-1 text-ink">{city.name}</p>
            <p className="min-h-7 text-body text-ink-muted">
              {minute === null ? null : (
                <>
                  {words.localTime}{" "}
                  <bdi
                    dir="ltr"
                    data-city-time=""
                    className="text-ink tabular-nums"
                  >
                    {timeIn(minute, city.timeZone, locale)}
                  </bdi>
                </>
              )}
            </p>
            {intro}
            {/* Only a press speaks: the visible time changes every minute. */}
            <p aria-live="polite" className="sr-only">
              {announced}
            </p>
          </div>
          <ul
            aria-label={words.cities}
            className="grid grid-cols-2 gap-x-6 border-t border-line-subtle @max-[16rem]/map:grid-cols-1"
          >
            {cities.map((item) => {
              const on = item.id === city.id;
              return (
                <li key={item.id} className="border-b border-line-subtle">
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => press(item.id)}
                    onPointerEnter={() => setPreview(item.id)}
                    onPointerLeave={() => setPreview(null)}
                    onFocus={() => setPreview(item.id)}
                    onBlur={() => setPreview(null)}
                    className={cn(
                      "flex min-h-12 w-full cursor-pointer items-center gap-3 py-2 text-start transition-colors duration-150 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus focus-visible:outline-solid",
                      on ? "font-semibold text-ink" : "text-ink-muted",
                    )}
                  >
                    {/* The pressed city's mark is an open eye, as on the map. */}
                    <svg
                      viewBox="0 0 12 12"
                      aria-hidden="true"
                      focusable="false"
                      fill="currentColor"
                      fillRule="evenodd"
                      className="city-mark size-3.5 shrink-0"
                    >
                      <path d={on ? OPEN : SHUT} />
                    </svg>
                    <span className="min-w-0 wrap-anywhere">
                      {item.name}
                      {item.note ? (
                        <span className="block text-small font-normal text-ink-muted">
                          {item.note}
                        </span>
                      ) : null}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
