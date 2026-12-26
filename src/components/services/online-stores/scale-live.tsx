"use client";

import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";
import { flushSync } from "react-dom";

import { useLevel } from "@/components/motion/use-motion-level";
import type { Direction } from "@/lib/i18n/editions";

import {
  balanceReducer,
  geometry,
  noChoices,
  sides,
  slotOf,
  tiltOf,
  topSlot,
  verdictOf,
  type BalanceAction,
  type Side,
} from "./balance";
import { Piece, withVars } from "./parts";
import { weightPictures } from "./pictures";
import { carry, createSwing, type Carry, type Swing } from "./swing";
import type { ScaleWords } from "./words";

const verdicts = ["none", "a", "b", "even"] as const;

/**
 * The balance with the reasons on both sides of it (AC-S8). The first side
 * hangs where lines begin: the right pan in Arabic, the left one in English.
 */
export function ScaleLive({
  dir,
  words,
  post,
  beam,
  pan,
}: {
  dir: Direction;
  words: Pick<ScaleWords, "sides" | "reasons" | "say" | "empty">;
  /** The three pictures, drawn on the server. */
  post: ReactNode;
  beam: ReactNode;
  pan: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const swing = useRef<Swing | null>(null);
  const carries = useRef(new Map<string, Carry>());
  // Where the beam belongs now. A weight in the air has not tipped it yet:
  // its landing asks for this again.
  const goal = useRef(0);
  const [choices, dispatch] = useReducer(balanceReducer, noChoices);
  const isFull = useLevel() === "full";
  const verdict = verdictOf(choices);
  // The pans from left to right, whatever the language.
  const [left, right] = dir === "rtl" ? (["b", "a"] as const) : sides;

  /** Lands what is in the air, and changes nothing else. */
  function settle() {
    for (const one of carries.current.values()) one.drop();
    carries.current.clear();
    for (const one of root.current?.querySelectorAll("[data-air]") ?? [])
      one.removeAttribute("data-air");
  }

  useLayoutEffect(() => {
    const balance = root.current?.querySelector<HTMLElement>(".os-balance");
    if (!balance) return;
    const own = createSwing(balance, geometry.arms);
    const flying = carries.current;
    swing.current = own;
    // It swings only while somebody looks.
    let isNear = false;
    const look = () =>
      isNear && !document.hidden ? own.resume() : own.pause();
    const near = new IntersectionObserver(([entry]) => {
      isNear = entry?.isIntersecting ?? false;
      look();
    });
    near.observe(balance);
    document.addEventListener("visibilitychange", look);
    return () => {
      near.disconnect();
      document.removeEventListener("visibilitychange", look);
      for (const one of flying.values()) one.drop();
      flying.clear();
      own.stop();
      swing.current = null;
      goal.current = 0;
      // A page that is left starts again (see counter-live.tsx).
      dispatch({ type: "empty" });
    };
  }, []);

  // Without the full movement the beam is simply where it belongs.
  useEffect(() => {
    if (!isFull) return;
    return () => {
      settle();
      swing.current?.to(goal.current, true);
    };
  }, [isFull]);

  const find = (query: string) =>
    root.current?.querySelector<HTMLElement>(query);

  function change(action: BalanceAction) {
    goal.current =
      tiltOf(balanceReducer(choices, action)) * (right === "a" ? 1 : -1);
    flushSync(() => dispatch(action));
  }

  function choose(side: Side, reason: number, on: boolean) {
    const id = `${side}${reason}`;
    const inPan = () => find(`.os-pan [data-weight="${id}"]`);
    const stand = find(`[data-stand="${id}"] .os-pc`);
    const layer = find(".os-carry");
    const flying = carries.current.get(id);
    const from =
      flying?.box() ?? (on ? stand : inPan())?.getBoundingClientRect();
    flying?.drop();
    carries.current.delete(id);
    stand?.removeAttribute("data-air");

    change({ type: "choose", side, reason, on });
    const target = on ? inPan() : stand;
    if (!isFull || !from || !target || !layer)
      return swing.current?.to(goal.current, !isFull);
    // Taken off, the pan rises at once. Put on, it sinks at the landing.
    if (!on) swing.current?.to(goal.current, false);
    target.setAttribute("data-air", "");
    const onLand = () => {
      carries.current.delete(id);
      target.removeAttribute("data-air");
      if (!on) return;
      swing.current?.hit(side === right ? 1 : -1);
      swing.current?.to(goal.current, false);
    };
    carries.current.set(
      id,
      carry(layer, target, from, () => target.getBoundingClientRect(), onLand),
    );
  }

  function empty() {
    settle();
    change({ type: "empty" });
    swing.current?.to(goal.current, !isFull);
    find(".os-side input")?.focus({ preventScroll: true });
  }

  const weights = (side: Side) =>
    choices[side].map((reason, index) => (
      <Piece
        key={reason}
        piece={weightPictures[side]}
        data-weight={`${side}${reason}`}
        data-top={index === topSlot || undefined}
        vars={{ "--s": slotOf(index, choices[side].length) }}
      />
    ));

  return (
    <div
      ref={root}
      className="os-weigh"
      style={withVars({
        "--ratio": geometry.width / geometry.height,
        "--fa": geometry.floor[0],
        "--fb": geometry.floor[1],
        "--fy": geometry.floor[2],
      })}
    >
      <div className="os-mid">
        <div className="os-balance" aria-hidden="true">
          <div style={geometry.post}>{post}</div>
          <div className="os-pan" style={geometry.pans[0]}>
            {pan}
            {weights(left)}
          </div>
          <div className="os-pan" style={geometry.pans[1]}>
            {pan}
            {weights(right)}
          </div>
          <div className="os-beam" style={geometry.beam}>
            {beam}
          </div>
        </div>
        <div className="os-verdict">
          <div className="os-says">
            <p role="status" aria-live="polite">
              {words.say[verdict]}
            </p>
            {/* Every answer keeps its room, so nothing around them moves. */}
            {verdicts.map((name) => (
              <i key={name} aria-hidden="true" data-text={words.say[name]} />
            ))}
          </div>
          <button
            type="button"
            className="os-clear"
            data-off={verdict === "none" || undefined}
            onClick={empty}
          >
            {words.empty}
          </button>
        </div>
      </div>
      {sides.map((side) => (
        <fieldset key={side} className={`os-side os-side-${side}`}>
          <legend>{words.sides[side]}</legend>
          {words.reasons[side].map((reason, index) => {
            const isOn = choices[side].includes(index);
            return (
              <label key={reason} className="os-choice">
                <input
                  type="checkbox"
                  checked={isOn}
                  onChange={(event) =>
                    choose(side, index, event.currentTarget.checked)
                  }
                />
                <span>{reason}</span>
                <span
                  className="os-stand"
                  data-stand={`${side}${index}`}
                  data-off={isOn || undefined}
                >
                  <Piece piece={weightPictures[side]} when="later" />
                </span>
              </label>
            );
          })}
        </fieldset>
      ))}
      <div className="os-carry" aria-hidden="true" />
    </div>
  );
}
