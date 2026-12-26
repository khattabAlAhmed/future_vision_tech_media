"use client";

import { useEffect, useLayoutEffect, useReducer, useRef } from "react";
import { flushSync } from "react-dom";

import { useLevel } from "@/components/motion/use-motion-level";
import { whenIdleAfterLoad } from "@/components/motion/when-idle";
import type { Locale } from "@/lib/i18n/editions";

import { Bay, colorOf } from "./bay";
import { Console } from "./console";
import { tallWindow } from "./geometry";
import {
  bayOrder,
  fieldNames,
  machineReducer,
  openMachine,
  partNames,
  type FieldName,
  type MachineAction,
  type PartName,
  type Role,
} from "./machine-state";
import { Paper, type Desk } from "./paper";
import { Iso, TwoPictures } from "./parts";
import {
  machinePictures,
  plateColors,
  platePictures,
  stripPictures,
} from "./pictures";
import { waysTo } from "./rails";
import { createRun, type Run } from "./run-engine";
import { samples } from "./samples";
import { sentenceOf } from "./sentence";
import type { MachineWords } from "./words";

/** Which of the two machines this window shows. */
const sizeNow = () => (matchMedia(tallWindow).matches ? "tall" : "wide");

/**
 * The machine with its switches (AC-C2 to AC-C6). One reducer holds all of
 * it. A press first lands whatever is still moving, then changes the state,
 * and then run-engine.ts shows how the change came about.
 */
export function MachineLive({
  locale,
  words,
  desk,
}: {
  locale: Locale;
  words: MachineWords;
  desk: Desk;
}) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLFieldSetElement>(null);
  const runRef = useRef<Run | null>(null);
  const [machine, dispatch] = useReducer(machineReducer, null, openMachine);
  const level = useLevel();
  const isFull = level === "full";
  const { field, parts, isPaperOut } = machine;
  const own = words.fields[field];

  useLayoutEffect(() => {
    if (!root.current) return;
    const run = createRun(root.current);
    runRef.current = run;
    const land = () => {
      run.settle();
      dispatch({ type: "land" });
    };
    // Nothing moves where nobody looks, or between places that have moved.
    const onHide = () => {
      if (document.hidden) land();
    };
    // A phone changes its height while it scrolls: only a new width matters.
    let width = innerWidth;
    const onResize = () => {
      if (innerWidth === width) return;
      width = innerWidth;
      land();
      const size = sizeNow();
      run.placePaper(machinePictures[size], size === "tall");
    };
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("resize", onResize);
      run.settle();
      runRef.current = null;
      // Next.js keeps a page it leaves, hidden, with its state. Coming back is
      // a new page view, so the machine starts again.
      dispatch({ type: "reset" });
    };
  }, []);

  useEffect(() => {
    if (!isFull) return;
    // A part that is added comes with its picture and not before it.
    const cancel = whenIdleAfterLoad(() => {
      const size = sizeNow();
      for (const { avif } of [
        ...plateColors.map((color) => platePictures[color][size]),
        stripPictures[size],
      ])
        new Image().src = avif.src;
    });
    return () => {
      cancel();
      // The level changed in the middle of a movement.
      runRef.current?.settle();
      dispatch({ type: "land" });
    };
  }, [isFull]);

  /** Lands everything, and gives the engine for the next movement. */
  function landed(): Run | null {
    const run = runRef.current;
    if (!run) return null;
    run.settle();
    flushSync(() => dispatch({ type: "land" }));
    return run;
  }
  const change = (action: MachineAction) => flushSync(() => dispatch(action));

  /** At `light` things change place with a short fade, at `still` at once. */
  const fade = (run: Run, ...elements: (Element | null)[]) => {
    if (level !== "still") run.fade(...elements);
  };

  function choose(next: FieldName) {
    const run = landed();
    if (!run) return;
    const uncover = isFull ? run.wipe() : null;
    change({ type: "field", field: next });
    if (uncover) uncover();
    else fade(run, ...run.screensIn(parts));
  }

  function setPart(part: PartName, isIn: boolean) {
    const run = landed();
    if (!run) return;
    const lift = isFull && !isIn ? run.liftOut(part) : null;
    run.shutters(() => change({ type: isIn ? "add" : "remove", part }));
    if (isIn && isFull) run.dropIn(part);
    else if (isIn) fade(run, run.partIn(part));
    lift?.();
  }

  /** The pressed button is gone, so the keyboard goes on from its place. */
  function setPartInBay(part: PartName, isIn: boolean) {
    setPart(part, isIn);
    const bay = `.cs-bay[data-part="${part}"]`;
    if (isIn && runRef.current?.focus(`${bay} .cs-part:not([inert]) .cs-off`))
      return;
    if (!isIn && runRef.current?.focus(`${bay} .cs-add`)) return;
    // It went in behind its shutter: its switch in the list is still there.
    list.current
      ?.querySelector<HTMLElement>(`[value="${part}"]`)
      ?.focus({ preventScroll: true });
  }

  function enter() {
    const run = landed();
    if (!run) return;
    if (isFull) run.press();
    change({ type: "enter", travels: isFull });
    if (!isFull) return fade(run, ...run.screensIn(parts));
    const ways = waysTo(
      parts.map((part) => bayOrder.indexOf(part)),
      {
        machine: machinePictures[sizeNow()],
        button: run.buttonAt(),
        isRtl: locale === "ar",
      },
    );
    run.enter(
      parts.map((part, i) => ({ part, way: ways[i] ?? [] })),
      (part) => change({ type: "arrive", part }),
    );
  }

  function turn(role: Role) {
    const run = landed();
    run?.shutters(() => change({ type: "role", role }));
  }

  function print() {
    const run = landed();
    if (!run) return;
    change({ type: "print" });
    const size = sizeNow();
    const mouth = run.placePaper(machinePictures[size], size === "tall");
    run.showPaper(isFull);
    if (isFull) run.feedPaper(mouth);
    else fade(run, run.paper());
  }

  function fold() {
    const run = landed();
    if (!run) return;
    const size = sizeNow();
    const mouth = run.placePaper(machinePictures[size], size === "tall");
    const draw = isFull ? run.drawIn(mouth) : null;
    change({ type: "fold" });
    run.focus(".cs-print");
    draw?.();
  }

  const foldRef = useRef(fold);
  useEffect(() => {
    foldRef.current = fold;
  });
  useEffect(() => {
    if (!isPaperOut) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") foldRef.current();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isPaperOut]);

  return (
    <>
      <div className="cs-setup">
        <h2>{words.try}</h2>
        <fieldset className="cs-keys">
          <legend className="sr-only">{words.field}</legend>
          {fieldNames.map((name) => (
            <label key={name}>
              <input
                type="radio"
                name="cs-field"
                value={name}
                autoComplete="off"
                checked={name === field}
                onChange={() => choose(name)}
              />
              <span>{words.fields[name].name}</span>
            </label>
          ))}
        </fieldset>
      </div>
      <fieldset ref={list} className="cs-parts">
        <legend className="sr-only">{words.parts}</legend>
        {partNames.map((part) => (
          <label key={part} data-color={colorOf(part)}>
            <input
              type="checkbox"
              role="switch"
              value={part}
              autoComplete="off"
              checked={parts.includes(part)}
              onChange={(event) => setPart(part, event.currentTarget.checked)}
            />
            <i />
            <b>{own[part].name}</b> <span>{words.about[part]}</span>
          </label>
        ))}
      </fieldset>
      <div className="cs-floor">
        <div
          ref={root}
          className="cs-mach"
          role="group"
          aria-label={words.parts}
          data-uses={samples[field].uses}
        >
          <i className="cs-ground" />
          <TwoPictures className="cs-body" when="first" {...machinePictures} />
          <ul className="cs-bays" data-fresh={machine.isFresh || undefined}>
            {bayOrder.map((part) => (
              <Bay
                key={part}
                part={part}
                machine={machine}
                locale={locale}
                words={words}
                onTick={(row, on) => dispatch({ type: "tick", row, on })}
                onChange={setPartInBay}
              />
            ))}
          </ul>
          <Console
            machine={machine}
            isRtl={locale === "ar"}
            words={words}
            onEnter={enter}
            onRole={turn}
            onPrint={isPaperOut ? fold : print}
          />
          <div className="cs-feed">
            {isPaperOut ? (
              <div className="cs-lift">
                <i className="cs-shade" />
                <Paper
                  machine={machine}
                  locale={locale}
                  words={words}
                  desk={desk}
                  onBack={fold}
                />
              </div>
            ) : null}
          </div>
          <div className="cs-fly" aria-hidden="true">
            <i className="cs-bead" />
            <i className="cs-bead" />
            <i className="cs-bead" />
          </div>
        </div>
        <div className="cs-tell">
          <p className="cs-say" role="status" aria-live="polite">
            <span>
              <Iso text={sentenceOf(machine, words, locale)} locale={locale} />
            </span>
          </p>
          <p className="cs-note">{words.note}</p>
        </div>
      </div>
    </>
  );
}
