"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
  type RefObject,
} from "react";

import { readLevel } from "@/components/motion/motion-store";
import { useMounted } from "@/components/motion/use-motion-level";
import type { Locale } from "@/lib/i18n/editions";

import { NameLines } from "./drawings";
import {
  atHome,
  board,
  dragWord,
  laidSlide,
  moveWords,
  startOf,
  type LettersRoom,
  type Slide,
} from "./letters-engine";
import {
  facts,
  firstLetters,
  lettersReducer,
  readingOf,
  type Fact,
} from "./letters-state";
import { circle, nameIn, nameText, thickness as limits } from "./names";
import { Mixed } from "./parts";
import { useFade } from "./use-fade";
import type { LettersWords } from "./words";

/** How long the words take to come together, and to go back. */
const laying = { full: 900, light: 260, still: 0 } as const;
/** After a hand lets go, the rest of the way is short. */
const landing = { full: 420, light: 260, still: 0 } as const;

/** The three lines that both words keep to. */
function Guides({ stroke }: { stroke: number }) {
  const half = stroke / 2;
  return (
    [
      ["height", -2.1 - half],
      ["middle", -1 - half],
      ["baseline", half],
    ] as const
  ).map(([name, y]) => (
    <path
      key={name}
      className="bi-guide"
      data-fact={name}
      d={`M-30 ${y.toFixed(3)}H40`}
    />
  ));
}

const Circles = ({ at }: { at: readonly number[] }) =>
  at.map((x) => <circle key={x} cx={x} cy={circle.y} r={circle.r} />);

/** A drawn word, and over it the four things it shares, each unseen. */
function DrawnWord({ locale, stroke }: { locale: Locale; stroke: number }) {
  const name = nameIn[locale](stroke);
  return (
    <g transform={`translate(${startOf(locale, stroke).toFixed(3)} 0)`}>
      <NameLines name={name} />
      <g className="bi-shared" data-fact="circle" strokeWidth={stroke}>
        <Circles at={name.circles} />
      </g>
      <path
        className="bi-shared"
        data-fact="height"
        strokeWidth={stroke}
        d={`M${name.tallAt} ${name.tallFrom}V${name.tallTo}`}
      />
      {name.dots ? (
        <path className="bi-shared" data-fact="dots" d={name.dots} />
      ) : null}
    </g>
  );
}

/** The word in a font that was not drawn for it, under our two circles. */
function ReadyWord({ stroke }: { stroke: number }) {
  const text = useRef<SVGTextElement>(null);
  const [circles, setCircles] = useState<readonly number[]>([]);
  useEffect(() => {
    let isGone = false;
    // The two a's, wherever this font puts them. Again when it has loaded.
    const measure = () => {
      if (isGone || !text.current) return;
      const written = text.current;
      setCircles(
        [1, 4].map((i) => {
          const { x, width } = written.getExtentOfChar(i);
          return Number((x + width / 2 + 0.06).toFixed(3));
        }),
      );
    };
    measure();
    document.fonts.ready.then(measure);
    return () => {
      isGone = true;
    };
  }, []);
  return (
    <>
      <text ref={text} className="bi-font" x=".06" y={stroke / 2}>
        {nameText.en}
      </text>
      <g className="bi-miss" strokeWidth={stroke}>
        <Circles at={circles} />
      </g>
    </>
  );
}

/** The drawing board: both words, their thickness, and what they share. */
export function LettersLive({ words }: { words: LettersWords }) {
  const id = useId();
  const [state, dispatch] = useReducer(lettersReducer, firstLetters);
  const { thickness, isReady, isLaid, fact } = state;
  const isMounted = useMounted();
  const [pointed, setPointed] = useState<Fact | null>(null);
  const boardRef = useRef<HTMLDivElement>(null);
  const arabicGuides = useRef<SVGSVGElement>(null);
  const englishGuides = useRef<SVGSVGElement>(null);
  const arabicWord = useRef<SVGSVGElement>(null);
  const englishWord = useRef<SVGSVGElement>(null);
  const slide = useRef<Slide>({ ...atHome });
  const stopDrag = useRef(() => {});
  const lasts = useRef(0);
  useFade(englishWord, isReady, [{ opacity: 0.2 }, { opacity: 1 }], 260);

  const roomOf = useCallback((): LettersRoom | null => {
    const [holder, ar, arWord, en, enWord] = [
      boardRef.current,
      arabicGuides.current,
      arabicWord.current,
      englishGuides.current,
      englishWord.current,
    ];
    return holder && ar && arWord && en && enWord
      ? {
          board: holder,
          arabic: { guides: ar, word: arWord },
          english: { guides: en, word: enWord },
        }
      : null;
  }, []);

  /** Sends both words to where the state says they are. */
  const settle = useCallback(
    (duration: number) => {
      const room = roomOf();
      if (!room) return;
      Object.assign(
        slide.current,
        isLaid ? laidSlide(room, thickness) : atHome,
      );
      moveWords(room, slide.current, duration);
      room.english.word.toggleAttribute("data-over", isLaid);
    },
    [isLaid, thickness, roomOf],
  );

  useLayoutEffect(() => {
    settle(lasts.current);
    lasts.current = 0;
  }, [settle]);
  useEffect(() => {
    if (!isLaid || !boardRef.current) return;
    // Its first report is only that it is watching.
    let isFirst = true;
    const watch = new ResizeObserver(() => {
      if (!isFirst) settle(0);
      isFirst = false;
    });
    watch.observe(boardRef.current);
    return () => {
      watch.disconnect();
    };
  }, [isLaid, settle]);

  // Next.js keeps a page it leaves, hidden, with its state.
  useLayoutEffect(
    () => () => {
      stopDrag.current();
      dispatch({ type: "reset" });
    },
    [],
  );

  function lay(next: boolean, times: typeof laying | typeof landing) {
    lasts.current = times[readLevel()];
    // A word that was let go where it already belongs changes no state.
    if (next === isLaid) {
      settle(lasts.current);
      lasts.current = 0;
    } else dispatch({ type: "lay", isLaid: next });
  }

  function hold(event: PointerEvent) {
    const room = roomOf();
    if (isReady || event.button !== 0 || !room) return;
    event.preventDefault();
    stopDrag.current();
    stopDrag.current = dragWord(
      room,
      slide.current,
      thickness,
      event.nativeEvent,
      (isOnWaw) => lay(isOnWaw, landing),
    );
  }

  const part = (
    locale: Locale,
    guides: RefObject<SVGSVGElement | null>,
    word: RefObject<SVGSVGElement | null>,
  ) => {
    const viewBox = `0 ${board.top} ${board[locale]} ${board.height}`;
    const isEnglish = locale === "en";
    return (
      <div className="bi-word" data-word={locale}>
        <svg ref={guides} className="bi-guides" viewBox={viewBox} aria-hidden>
          <Guides stroke={thickness} />
        </svg>
        <svg
          ref={word}
          className="bi-ink"
          viewBox={viewBox}
          role="img"
          aria-label={nameText[locale]}
          lang={locale}
          onPointerDown={isEnglish ? hold : undefined}
        >
          {isEnglish && isReady ? (
            <ReadyWord stroke={thickness} />
          ) : (
            <DrawnWord locale={locale} stroke={thickness} />
          )}
        </svg>
      </div>
    );
  };

  return (
    <>
      <div
        ref={boardRef}
        className="bi-board"
        data-fact={pointed ?? fact ?? undefined}
      >
        {part("en", englishGuides, englishWord)}
        {part("ar", arabicGuides, arabicWord)}
      </div>
      <div className="bi-tools">
        <label className="bi-thick">
          <span>{words.thick}</span>
          <i>{words.thin}</i>
          <input
            type="range"
            className="bi-range"
            min={limits.min}
            max={limits.max}
            step={0.005}
            value={thickness}
            aria-label={words.thick}
            aria-valuetext={`${Math.round(((thickness - limits.min) / (limits.max - limits.min)) * 100)}%`}
            onChange={({ target }) =>
              dispatch({ type: "thickness", thickness: Number(target.value) })
            }
          />
          <i>{words.thickest}</i>
        </label>
        <fieldset className="bi-modes">
          <legend>{words.word}</legend>
          {[false, true].map((ready) => (
            <label key={String(ready)}>
              <input
                type="radio"
                name={`${id}-mode`}
                value={ready ? "ready" : "drawn"}
                checked={isReady === ready}
                onChange={() => {
                  lasts.current = laying[readLevel()] && laying.light;
                  dispatch({ type: "write", isReady: ready });
                }}
              />
              <span>{ready ? words.ready : words.drawn}</span>
            </label>
          ))}
        </fieldset>
        <div className="bi-lay">
          <small>{words.drag}</small>
          <button
            type="button"
            className="bi-press"
            onClick={() => lay(!isLaid, laying)}
          >
            <Mixed text={isLaid ? words.back : words.match} />
          </button>
        </div>
      </div>
      <p className="bi-say bi-reading" role="status">
        <Mixed text={words.say[readingOf(state)]} />
      </p>
      <ul className="bi-facts">
        {facts.map((name) => (
          <li key={name}>
            <button
              type="button"
              aria-pressed={isMounted ? fact === name : undefined}
              onClick={() => dispatch({ type: "fact", fact: name })}
              onPointerEnter={() => setPointed(name)}
              onPointerLeave={() => setPointed(null)}
              onFocus={() => setPointed(name)}
              onBlur={() => setPointed(null)}
            >
              <span>
                <Mixed text={words.facts[name]} />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
