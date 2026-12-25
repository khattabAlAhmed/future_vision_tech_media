"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { useMounted } from "@/components/motion/use-motion-level";
import { locales, type Locale } from "@/lib/i18n/editions";

import { placeOf, sizeAt, type Bench } from "./bench-size";
import { firstTextSeconds } from "./first-text";
import { sampleSizes, sampleThemes, type SampleTheme } from "./sample-parts";
import type { BenchWords } from "./words";

interface BenchLiveProps {
  locale: Locale;
  words: BenchWords;
  /** The roastery's page, written on the server in both languages. */
  sites: Readonly<Record<Locale, ReactNode>>;
  pictures: Readonly<Record<SampleTheme, ReactNode>>;
}

/** The sample site and the four things to try on it (AC-W7, AC-W8). */
export function BenchLive({ locale, words, sites, pictures }: BenchLiveProps) {
  const id = useId();
  const rig = useRef<HTMLDivElement>(null);
  const [bench, setBench] = useState<Bench & { startsAtPhone: boolean }>();
  // Until the visitor moves it, the handle stands where why.css puts it.
  const [moved, setMoved] = useState<number>();
  const [isGliding, setIsGliding] = useState(false);
  const [asked, setAsked] = useState<readonly SampleTheme[]>(["day"]);
  const [picked, setPicked] = useState<SampleTheme>("day");
  const [shown, setShown] = useState<SampleTheme>("day");
  const [language, setLanguage] = useState<Locale>();
  const isMounted = useMounted();
  const firstText = useFirstText();

  useEffect(() => {
    const element = rig.current;
    if (!element) return;
    // The two widths of why.css.
    const resized = new ResizeObserver(() =>
      setBench({
        full: element.clientWidth,
        isNarrow: matchMedia("(width < 35rem)").matches,
        startsAtPhone: matchMedia("(width < 47.5rem)").matches,
      }),
    );
    resized.observe(element);
    return () => resized.disconnect();
  }, []);

  // A theme changes with its picture ready, so nothing flashes.
  useEffect(() => {
    if (picked === shown) return;
    let isWanted = true;
    const show = () => {
      if (isWanted) setShown(picked);
    };
    const image = rig.current?.querySelector<HTMLImageElement>(
      `[data-picture="${picked}"] img`,
    );
    (image?.decode() ?? Promise.resolve()).then(show, show);
    return () => {
      isWanted = false;
    };
  }, [picked, shown]);

  const place = moved ?? (bench?.startsAtPhone ? 0 : 1);
  const size = bench ? sizeAt(place, bench) : "computer";
  const sampleLanguage = language ?? locale;
  const askFor = (theme: SampleTheme) =>
    setAsked((themes) =>
      themes.includes(theme) ? themes : [...themes, theme],
    );

  return (
    <>
      <div
        className="ww-bench ww-skin"
        data-skin={shown}
        data-glide={isGliding || undefined}
        style={
          moved === undefined
            ? undefined
            : ({ "--ww-at": moved } as CSSProperties)
        }
      >
        <div className="web-wrap">
          <div ref={rig} className="ww-rig">
            <div className="ww-floor">
              <span className="ww-size" aria-hidden="true">
                {bench && words.sizes.options[size]}
              </span>
              {/*
               * A picture of a site, not a part of this page. Its words are
               * real text in the server's HTML, so search engines and AI
               * tools read them; nothing in it is a heading, a link or a
               * menu. To a screen reader it is one image, named by the note
               * below. Some browsers still walk into an image, so its inside
               * is hidden from them once the code runs, and only then:
               * reading tools drop what the HTML itself marks as hidden.
               */}
              <div className="ww-shop" role="img" aria-labelledby={`${id}note`}>
                <div
                  className="ww-site"
                  aria-hidden={isMounted || undefined}
                  lang={sampleLanguage}
                  dir={sampleLanguage === "ar" ? "rtl" : "ltr"}
                >
                  <div className="ww-pictures">
                    {sampleThemes
                      .filter((theme) => asked.includes(theme))
                      .map((theme) => (
                        <div
                          key={theme}
                          data-picture={theme}
                          data-on={theme === shown || undefined}
                        >
                          {pictures[theme]}
                        </div>
                      ))}
                  </div>
                  <div
                    key={sampleLanguage}
                    className="ww-words"
                    data-turned={language ? "" : undefined}
                  >
                    {sites[sampleLanguage]}
                  </div>
                </div>
              </div>
              <span className="ww-edge" aria-hidden="true" />
            </div>
            <div className="web-lever web-lever-slim ww-lever">
              <input
                className="web-lever-input"
                type="range"
                aria-label={words.handle}
                aria-valuetext={words.sizes.options[size]}
                min={0}
                max={100}
                value={Math.round(place * 100)}
                onChange={(event) => {
                  setIsGliding(false);
                  setMoved(event.currentTarget.valueAsNumber / 100);
                }}
              />
              <span className="web-lever-rail" aria-hidden="true" />
              <span className="web-lever-knob" aria-hidden="true" />
            </div>
          </div>
        </div>
      </div>

      <div className="web-wrap">
        <div className="ww-proofs">
          <Proof id={`${id}sizes`} {...words.sizes}>
            {sampleSizes.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={option === size}
                onClick={() => {
                  if (!bench) return;
                  setIsGliding(true);
                  setMoved(placeOf(option, bench));
                }}
              >
                {words.sizes.options[option]}
              </button>
            ))}
          </Proof>
          <Proof id={`${id}themes`} {...words.themes}>
            {sampleThemes.map((option) => (
              <button
                key={option}
                type="button"
                className="ww-swatch ww-skin"
                data-skin={option}
                aria-pressed={option === picked}
                onPointerEnter={() => askFor(option)}
                onFocus={() => askFor(option)}
                onClick={() => {
                  askFor(option);
                  setPicked(option);
                }}
              >
                {words.themes.options[option]}
              </button>
            ))}
          </Proof>
          <Proof id={`${id}languages`} {...words.languages}>
            {locales.map((option) => (
              <button
                key={option}
                type="button"
                lang={option}
                aria-pressed={option === sampleLanguage}
                onClick={() => setLanguage(option)}
              >
                {words.languages.options[option]}
              </button>
            ))}
          </Proof>
          <div>
            <h3>{words.speed.title}</h3>
            <p>{words.speed.text}</p>
            {firstText && (
              <p className="ww-clock">
                <b>{firstText}</b> <span>{words.speed.unit}</span>
              </p>
            )}
          </div>
        </div>
        <p id={`${id}note`} className="ww-note">
          {words.note}
        </p>
      </div>
    </>
  );
}

function Proof({
  id,
  title,
  text,
  children,
}: {
  id: string;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div>
      <h3 id={id}>{title}</h3>
      <p>{text}</p>
      <div className="ww-options" role="group" aria-labelledby={id}>
        {children}
      </div>
    </div>
  );
}

/**
 * How long the first text of this page took, from the visitor's own browser.
 * Nothing when the browser does not say, or when the numbers belong to another
 * page of the site, which was opened first.
 */
function useFirstText(): string | null {
  const [seconds, setSeconds] = useState<string | null>(null);
  useEffect(() => {
    const [visit] = performance.getEntriesByType("navigation");
    if (!visit || new URL(visit.name).pathname !== location.pathname) return;
    const painted = new PerformanceObserver((list) => {
      const [paint] = list.getEntriesByName("first-contentful-paint");
      if (!paint) return;
      setSeconds(
        firstTextSeconds({
          paintedAt: paint.startTime,
          activatedAt:
            (visit as { activationStart?: number }).activationStart ?? 0,
          wasHidden: performance
            .getEntriesByType("visibility-state")
            .some(
              ({ name, startTime }) =>
                name === "hidden" && startTime < paint.startTime,
            ),
        }),
      );
    });
    painted.observe({ type: "paint", buffered: true });
    return () => painted.disconnect();
  }, []);
  return seconds;
}
