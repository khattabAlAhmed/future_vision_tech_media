"use client";

import { useEffect, useId, useRef, type RefObject } from "react";

import { useMounted } from "@/components/motion/use-motion-level";
import type { Locale } from "@/lib/i18n/editions";

import { cssOf } from "./color";
import { LargeWindow, NameLines, SmallWindow } from "./drawings";
import { glassColors, glassNames, groups, type Group } from "./glass";
import { useGlass } from "./glass-provider";
import { checkName, type GlassState } from "./glass-state";
import { nameIn, printThickness } from "./names";
import { Mixed, Piece, withVars } from "./parts";
import { paneUnder, startHand } from "./piece-hand";
import { windowNames, type WindowName } from "./pictures";
import { fill, sentenceOf, stillWords } from "./sentence";
import { useFade } from "./use-fade";
import type { BenchWords } from "./words";

const windowFade: Keyframe[] = [
  { opacity: 0 },
  { opacity: 0, offset: 0.3 },
  { opacity: 1 },
];

/** The name alone, on the first colour: how it will read on the sign. */
function Sample({ locale }: { locale: Locale }) {
  const name = nameIn[locale](printThickness);
  const top = name.tallTo - 0.05;
  const bottom =
    locale === "ar" ? 0.92 + name.stroke / 2 : name.stroke / 2 + 0.05;
  return (
    <i className="bi-sample">
      <svg
        viewBox={`${name.left - 0.05} ${top} ${name.width + 0.1} ${bottom - top}`}
        aria-hidden
      >
        <g className="bi-name">
          <NameLines name={name} />
        </g>
      </svg>
    </i>
  );
}

/** How clear the name is on the sign (AC-B4). */
function Check({
  identity,
  locale,
  words,
}: {
  identity: GlassState["identity"];
  locale: Locale;
  words: BenchWords["check"];
}) {
  const { ratio, isClear } = checkName(identity.a);
  return (
    <div className="bi-check" data-weak={!isClear || undefined}>
      <p>{words.title}</p>
      <Sample locale={locale} />
      <p className="bi-ratio">
        <b>
          <Mixed text={fill(words.ratio, { n: ratio })} />
        </b>{" "}
        <span>{isClear ? words.clear : words.weak}</span>
      </p>
    </div>
  );
}

/**
 * The bench under the room (AC-B2, AC-B4): the window itself, its three
 * shapes, its three colours, and the eight pieces of glass.
 */
export function Bench({
  frame,
  locale,
  words: allWords,
  isStill,
  onTouch,
  onLight,
  onPrepare,
}: {
  frame: RefObject<HTMLDivElement | null>;
  locale: Locale;
  words: BenchWords;
  /** The picture of the room cannot change here. */
  isStill: boolean;
  /** The first press or focus, which opens the live picture. */
  onTouch: () => void;
  /** Lets one colour stand out, or none. */
  onLight: (group: Group | null) => void;
  /** A window is about to be chosen. */
  onPrepare: (shape: WindowName) => void;
}) {
  const id = useId();
  const words = isStill ? stillWords(allWords) : allWords;
  const [state, dispatch] = useGlass();
  const { identity, group } = state;
  const isMounted = useMounted();
  const tray = useRef<HTMLUListElement>(null);
  const glass = useRef<SVGGElement>(null);
  const shape = useRef(identity.shape);
  useEffect(() => {
    shape.current = identity.shape;
  }, [identity.shape]);
  useFade(glass, identity.shape, windowFade, 850);

  useEffect(() => {
    if (!tray.current || !frame.current) return;
    return startHand({
      tray: tray.current,
      frame: frame.current,
      shape: () => shape.current,
      onLight,
      onDrop: (piece, onto) =>
        dispatch({ type: "glass", glass: piece, group: onto }),
    });
  }, [frame, onLight, dispatch]);

  return (
    <div
      className="bi-bench"
      role="group"
      aria-labelledby={`${id}-invite`}
      onPointerDownCapture={onTouch}
      onFocusCapture={onTouch}
      // A screen reader or a voice may press without either of them.
      onClickCapture={onTouch}
    >
      <div className="bi-ask">
        <p id={`${id}-invite`} className="bi-invite">
          {words.invite}
        </p>
        <p className="bi-note">{words.note}</p>
      </div>
      <div
        ref={frame}
        className="bi-frame"
        data-on={group}
        onClick={({ currentTarget, clientX, clientY }) => {
          const pane = paneUnder(
            currentTarget,
            identity.shape,
            clientX,
            clientY,
          );
          if (pane) dispatch({ type: "group", group: pane.group });
        }}
        onPointerMove={({ pointerType, currentTarget, clientX, clientY }) => {
          if (pointerType === "touch") return;
          const pane = paneUnder(
            currentTarget,
            identity.shape,
            clientX,
            clientY,
          );
          onLight(pane?.group ?? null);
        }}
        onPointerLeave={() => onLight(null)}
      >
        <LargeWindow shape={identity.shape} glass={glass} />
      </div>
      <fieldset className="bi-shapes">
        <legend className="sr-only">{words.shape}</legend>
        {windowNames.map((name) => (
          <label
            key={name}
            onPointerEnter={({ pointerType }) => {
              if (pointerType !== "touch") onPrepare(name);
            }}
          >
            <input
              type="radio"
              name={`${id}-shape`}
              value={name}
              checked={identity.shape === name}
              onChange={() => dispatch({ type: "shape", shape: name })}
            />
            <SmallWindow shape={name} />
            <span>{words.shapes[name]}</span>
          </label>
        ))}
      </fieldset>
      <fieldset className="bi-groups">
        <legend className="sr-only">{words.invite}</legend>
        {groups.map((name) => (
          <label
            key={name}
            data-group={name}
            onPointerEnter={() => onLight(name)}
            onPointerLeave={() => onLight(null)}
          >
            <input
              type="radio"
              name={`${id}-group`}
              value={name}
              checked={group === name}
              onChange={() => dispatch({ type: "group", group: name })}
            />
            <Piece glass={identity[name]} />
            <span>
              <b>{words.groups[name]}</b>{" "}
              <small>{words.glass[identity[name]]}</small>
            </span>
          </label>
        ))}
      </fieldset>
      <ul ref={tray} className="bi-tray">
        {glassNames.map((name) => (
          <li key={name}>
            <button
              type="button"
              data-glass={name}
              data-on={identity[group] === name || undefined}
              aria-pressed={isMounted ? identity[group] === name : undefined}
              style={withVars({ "--glow": cssOf(glassColors[name]) })}
              onClick={() => dispatch({ type: "glass", glass: name })}
            >
              <Piece glass={name} />
              <span>{words.glass[name]}</span>
            </button>
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="bi-press bi-suggest"
        onClick={() => dispatch({ type: "suggest" })}
      >
        {words.suggest}
      </button>
      <Check identity={identity} locale={locale} words={words.check} />
      <p className="bi-say" role="status">
        <Mixed text={sentenceOf(state, words)} />
      </p>
    </div>
  );
}
