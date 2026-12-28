"use client";

import {
  memo,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";

import type { Locale } from "@/lib/i18n/editions";

import { Choices } from "./choices";
import { Glow, windowPlaces } from "./house-windows";
import { useMonth } from "./month-provider";
import { countOf, monthOf, openPost, postOn, type Said } from "./month-state";
import {
  fill,
  HouseScene,
  Iso,
  Pane,
  percent,
  PostFacts,
  withVars,
} from "./parts";
import { closePictures } from "./pictures";
import {
  columns,
  dayCount,
  goals,
  kinds,
  type Kind,
  type Month,
  type Post,
} from "./plan";
import { startStage, type Stage } from "./stage-engine";
import type { PlanWords, StageWords } from "./words";

/**
 * The sentence of a post. The page's HTML has all of them, in the lists for a
 * page without code (stage.tsx), so they are not sent a second time.
 */
const sentenceOf = (goal: string, { id }: Post): string =>
  document.querySelector(`#sm-${goal}-${id} .sm-line`)?.textContent ?? "";

/** Where a key takes the focus, by days, as the eye sees the house. */
function stepOf(key: string, day: number, isMirrored: boolean): number | null {
  const ahead = isMirrored ? -1 : 1;
  switch (key) {
    case "ArrowRight":
      return ahead;
    case "ArrowLeft":
      return -ahead;
    case "ArrowDown":
      return columns;
    case "ArrowUp":
      return -columns;
    case "Home":
      return 1 - day;
    case "End":
      return dayCount - day;
    default:
      return null;
  }
}

const Windows = memo(function Windows({
  month,
  tabStop,
  hint,
  words,
}: {
  month: Month;
  tabStop: number;
  hint: string;
  words: PlanWords;
}) {
  return (
    <div className="sm-sheet sm-house" role="group" aria-label={hint}>
      {windowPlaces.map((place, i) => {
        const day = i + 1;
        const post = postOn(month, day);
        return (
          <button
            key={day}
            type="button"
            data-day={day}
            data-lit={post ? "" : undefined}
            tabIndex={day === tabStop ? 0 : -1}
            style={place}
            aria-label={
              post
                ? fill(words.window, { n: day, kind: words.kinds[post.kind] })
                : fill(words.dark, { n: day })
            }
          >
            <Glow />
            <b aria-hidden="true">{day}</b>
          </button>
        );
      })}
    </div>
  );
});

/** The window from near. The post stands behind its opening. */
const BigWindow = memo(function BigWindow() {
  const { window: wall, shutters } = closePictures;
  const [left, top, width, height] = wall.opening;
  return (
    <div
      className="sm-big"
      aria-hidden="true"
      style={withVars({
        "--sm-shape": wall.width / wall.height,
        "--sm-ox": percent(left),
        "--sm-oy": percent(top),
        "--sm-ow": percent(width),
        "--sm-oh": percent(height),
      })}
    >
      <div className="sm-deep">
        <div className="sm-seen" />
        <i className="sm-shade" />
        <i className="sm-unlit" />
      </div>
      <picture>
        <img
          src={wall.src}
          width={wall.width}
          height={wall.height}
          alt=""
          loading="lazy"
        />
      </picture>
      <canvas
        className="sm-tint"
        width={wall.width / 2}
        height={wall.height / 2}
      />
      <div className="sm-leaves">
        {[shutters.start, shutters.end].map((leaf) => (
          <i key={leaf.src} className="sm-leaf">
            <picture>
              <img
                src={leaf.src}
                width={leaf.width}
                height={leaf.height}
                alt=""
                loading="lazy"
              />
            </picture>
          </i>
        ))}
      </div>
    </div>
  );
});

function sayText(
  said: Said,
  month: Month,
  kind: Kind | null,
  { say, rest }: StageWords,
  { kinds: names }: PlanWords,
): string {
  switch (said.line) {
    case "rest":
      return rest[said.day % rest.length] ?? "";
    case "kind":
      return kind
        ? fill(say.kind, { kind: names[kind], n: countOf(month, kind) })
        : "";
    case "moved":
    case "swapped":
      return fill(say[said.line], { a: said.from, b: said.to });
    default:
      return say[said.line];
  }
}

/**
 * The month (AC-H1 to AC-H9). One reducer holds what the visitor chose, this
 * file draws it, and `stage-engine.ts` moves the light and the window after it.
 */
export function StageLive({
  locale,
  words,
  plan,
  plain,
  children,
}: {
  locale: Locale;
  words: StageWords;
  plan: PlanWords;
  /** The three months in words. */
  plain: ReactNode;
  /** The title and what stands beside it. */
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<Stage | null>(null);
  const [state, dispatch] = useMonth();
  const first = useRef(state);
  const { goal, kind, near, said, tabStop } = state;
  const month = monthOf(state);
  const isMirrored = locale === "ar";

  // The words of a post stay while its window closes.
  const post = openPost(state);
  const [told, setTold] = useState<{ post: Post; sentence: string } | null>(
    null,
  );
  if (post && post !== told?.post)
    setTold({ post, sentence: sentenceOf(goal, post) });

  useLayoutEffect(() => {
    if (!root.current) return;
    const own = startStage(root.current, first.current, isMirrored, {
      onMove: (from, to) => dispatch({ type: "move", from, to }),
      onRefuse: (day) => dispatch({ type: "refuse", day }),
    });
    stage.current = own;
    return () => {
      own.stop();
      stage.current = null;
    };
  }, [dispatch, isMirrored]);
  useLayoutEffect(() => stage.current?.show(state), [state]);

  const isNear = near !== null;
  useEffect(() => {
    if (!isNear) return;
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented)
        dispatch({ type: "close" });
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isNear, dispatch]);

  const dayOf = (target: EventTarget) =>
    Number(
      (target as Element).closest<HTMLElement>("[data-day]")?.dataset.day ?? 0,
    );
  function onKeyDown(event: KeyboardEvent) {
    const day = dayOf(event.target);
    const step = day ? stepOf(event.key, day, isMirrored) : null;
    if (step === null) return;
    event.preventDefault();
    const next = day + step;
    if (next < 1 || next > dayCount) return;
    dispatch({ type: "stop", day: next });
    root.current
      ?.querySelector<HTMLElement>(`[data-day="${next}"]`)
      ?.focus({ preventScroll: true });
  }

  const isAboutMove = /moved|swapped|fixed/.test(said.line);
  return (
    <>
      <section
        ref={root}
        aria-labelledby="service-title"
        data-tone="dark"
        data-told={isAboutMove || undefined}
        className="sm-night sm-stage"
      >
        <div className="sm-intro">{children}</div>
        <div className="sm-pick">
          <h2>{words.try}</h2>
          <p>{words.hint}</p>
          <Choices
            className="sm-goals"
            legend={words.goal}
            isLegendHidden
            names={goals}
            words={words.goals}
            value={goal}
            onChoose={(name) => dispatch({ type: "goal", goal: name })}
          />
        </div>
        <div className="sm-kinds" role="group" aria-label={words.kind}>
          {kinds.map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === kind}
              onClick={() => dispatch({ type: "kind", kind: name })}
            >
              <Pane kind={name} />
              <span>{plan.kinds[name]}</span>{" "}
              <b>
                <bdi>{countOf(month, name)}</bdi>
              </b>
            </button>
          ))}
        </div>
        {/* Its windows are buttons. A press beside them only goes back. */}
        <HouseScene
          still="stage"
          isFirst
          onKeyDown={onKeyDown}
          onClick={({ target }) => {
            const day = dayOf(target);
            if (day) dispatch({ type: "press", day });
            else if (!(target as Element).closest(".sm-big"))
              dispatch({ type: "close" });
          }}
          onFocus={({ target }) => stage.current?.point(dayOf(target) || null)}
          onBlur={() => stage.current?.point(null)}
          onPointerOver={({ target, pointerType }) => {
            if (pointerType === "mouse")
              stage.current?.point(dayOf(target) || null);
          }}
          onPointerLeave={() => stage.current?.point(null)}
          front={
            <>
              <div className="sm-veil" />
              <BigWindow />
            </>
          }
        >
          <Windows
            month={month}
            tabStop={tabStop}
            hint={words.hint}
            words={plan}
          />
        </HouseScene>
        {/* The engine shows and hides it, after the window has moved. */}
        <div className="sm-post" role="group" tabIndex={-1} hidden>
          {told ? (
            <div key={`${goal}-${told.post.id}`} className="sm-words">
              <PostFacts {...told} words={plan} locale={locale} />
            </div>
          ) : null}
          <div className="sm-shift">
            {([-1, 1] as const).map((way) => (
              <button
                key={way}
                type="button"
                disabled={near === (way < 0 ? 1 : dayCount)}
                onClick={() => dispatch({ type: "shift", way })}
              >
                {way < 0 ? words.earlier : words.later}
              </button>
            ))}
          </div>
          <div className="sm-steer">
            {([-1, 1] as const).map((way) => (
              <button
                key={way}
                type="button"
                className="sm-go"
                onClick={() => dispatch({ type: "step", way })}
              >
                {way < 0 ? words.before : words.after}
              </button>
            ))}
            <button type="button" onClick={() => dispatch({ type: "close" })}>
              {words.close}
            </button>
          </div>
        </div>
        <div className="sm-foot">
          <p className="sm-say" role="status">
            <span>
              <Iso
                text={sayText(said, month, kind, words, plan)}
                locale={locale}
              />
            </span>
          </p>
          <p>{words.note}</p>
        </div>
      </section>
      {plain}
    </>
  );
}
