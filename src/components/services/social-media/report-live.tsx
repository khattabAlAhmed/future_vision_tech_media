"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

import { readLevel } from "@/components/motion/motion-store";
import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import type { Locale } from "@/lib/i18n/editions";

import { Choices } from "./choices";
import { Glow, windowPlaces } from "./house-windows";
import { dusks } from "./lamps";
import { useMonth } from "./month-provider";
import { inOrder } from "./month-state";
import { fill, HouseScene, Iso } from "./parts";
import { measures, type Measure, type Month } from "./plan";
import {
  levelOf,
  markedIn,
  nextMonth,
  resultOf,
  strengthOf,
} from "./report-state";
import { openTheatre, type Theatre } from "./theatre";
import type { PlanWords, ReportWords } from "./words";

/** The marked windows swell once the lights of a new measure have settled. */
const settled = 780;

interface Shown {
  month: Month;
  measure: Measure;
  isNext: boolean;
}

/**
 * The report (AC-H12). It reads the launch month as the visitor left it, so a
 * post that was moved is reported on its new day.
 */
export function ReportLive({
  locale,
  words,
  plan,
  plain,
  children,
}: {
  locale: Locale;
  words: ReportWords;
  plan: PlanWords;
  /** All the findings, for a page without code. */
  plain: ReactNode;
  /** The heading and its paragraph. */
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const theatre = useRef<Theatre | null>(null);
  const [{ months }] = useMonth();
  const month = months.launch;
  const [measure, setMeasure] = useState<Measure>("reach");
  const [isNext, setIsNext] = useState(false);
  /** The marked day whose sentence is under the pointer or has the focus. */
  const [meant, setMeant] = useState<number | null>(null);
  const shown = useRef<Shown | null>(null);
  const isMirrored = locale === "ar";
  const { best, lowest } = markedIn(month, measure);
  const facts = words.facts[measure];

  useLayoutEffect(() => {
    const scene = root.current?.querySelector<HTMLElement>(".sm-scene");
    if (!scene) return;
    const own = openTheatre(scene, {
      dusk: dusks.report,
      isMirrored,
      onAwake(isAwake) {
        // A weak device or a slow line waits for the first press.
        if (isAwake && readLevel() !== "light") own.bring();
      },
    });
    theatre.current = own;
    return () => {
      own.stop();
      theatre.current = null;
      shown.current = null;
      // Next.js keeps a page it leaves, hidden, with its state.
      setMeasure("reach");
      setIsNext(false);
      setMeant(null);
    };
  }, [isMirrored]);

  useEffect(() => {
    const own = theatre.current;
    if (!own) return;
    const was = shown.current;
    shown.current = { month, measure, isNext };
    if (was) own.bring();
    const way = was && was.isNext !== isNext ? "night" : "swift";
    if (isNext) own.month(nextMonth, way);
    else own.month(month, way, (post) => strengthOf(measure, post));
    if (!was || isNext || was.measure === measure) return;
    const marked = markedIn(month, measure);
    const timer = setTimeout(
      () => own.swell([marked.best, marked.lowest]),
      settled,
    );
    return () => clearTimeout(timer);
  }, [month, measure, isNext, isMirrored]);

  const mean = (day: number | null) => {
    setMeant(day);
    if (day) theatre.current?.swell([day]);
  };
  const finding = (label: string, text: string, day: number) => (
    // Reached with Tab, so that the keyboard too can light its window.
    <div
      tabIndex={0}
      data-hot={meant === day || undefined}
      onFocus={() => mean(day)}
      onBlur={() => mean(null)}
      onPointerEnter={({ pointerType }) => {
        if (pointerType === "mouse") mean(day);
      }}
      onPointerLeave={({ pointerType }) => {
        if (pointerType === "mouse") mean(null);
      }}
    >
      <dt>{label}</dt>
      <dd>
        <b className="sm-num" aria-hidden="true">
          {day}
        </b>
        <span>
          <Iso text={fill(text, { n: day })} locale={locale} />
        </span>
      </dd>
    </div>
  );

  return (
    <section
      ref={root}
      aria-labelledby="sm-report"
      data-tone="dark"
      data-next={isNext || undefined}
      className="sm-night sm-report"
    >
      <HouseScene still="report">
        <div className="sm-sheet sm-house" aria-hidden="true">
          {windowPlaces.map((place, i) => {
            const day = i + 1;
            const isMarked = !isNext && (day === best || day === lowest);
            return (
              <span
                key={day}
                style={place}
                data-mark={isMarked || undefined}
                data-hot={(isMarked && meant === day) || undefined}
              >
                <Glow />
                <b>{day}</b>
              </span>
            );
          })}
        </div>
      </HouseScene>
      <div className="sm-intro">{children}</div>
      <div className="sm-measure sm-live">
        <Choices
          className="sm-goals"
          legend={words.measure}
          names={measures}
          words={words.measures}
          value={measure}
          onChoose={(name) => {
            setMeasure(name);
            setIsNext(false);
          }}
        />
        <p className="sm-about">{words.about[measure]}</p>
      </div>
      <div className="sm-found sm-live" role="status">
        <dl className="sm-facts">
          {finding(words.labels.best, facts.best, best)}
          {finding(words.labels.lowest, facts.lowest, lowest)}
          <div>
            <dt>{words.labels.change}</dt>
            <dd>
              <Iso text={facts.change} locale={locale} />
            </dd>
          </div>
        </dl>
        <p className="sm-then">{words.nextSay}</p>
      </div>
      <ul className="sr-only">
        {inOrder(month).map((post) => (
          <li key={post.id}>
            {fill(words.row, {
              n: post.day,
              kind: plan.kinds[post.kind],
              level: words.levels[levelOf(resultOf(measure, post))] ?? "",
            })}
          </li>
        ))}
      </ul>
      <div className="sm-turn sm-live">
        <button
          type="button"
          className={buttonStyles({ size: "lg" })}
          onClick={() => setIsNext(!isNext)}
        >
          <FacetLayer />
          {isNext ? words.back : words.next}
        </button>
      </div>
      {plain}
    </section>
  );
}
