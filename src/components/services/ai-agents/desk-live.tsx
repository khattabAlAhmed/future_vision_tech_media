"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";

import { useMounted } from "@/components/motion/use-motion-level";
import type { Market } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import {
  allReplies,
  passOf,
  replyText,
  sayText,
  stepText,
} from "./answer-text";
import { startDesk, type DeskShow } from "./desk-show";
import { canAskAgain, deskReducer, openDesk } from "./desk-state";
import { LampBody, LampLight } from "./lamp-body";
import { Paper } from "./paper";
import { insetsOf, Mixed, RoomFor, withVars } from "./parts";
import { deskPictures } from "./pictures";
import {
  answerTo,
  asksFor,
  paperNames,
  type Answer,
  type AskName,
} from "./showroom";
import type { ExampleWords } from "./words";

/** How the newest slips lie on each other in the tray. */
const slipPlaces = [
  { turn: -1.7, x: 0, y: 0 },
  { turn: 1.3, x: 3, y: 2 },
  { turn: -0.6, x: -3, y: 4 },
  { turn: 2, x: 1, y: 6 },
] as const;

const short = (value: number) => Number(value.toFixed(4));

/** The printer beside its tape: how large it is for the slot to fit. */
const printerVars = (() => {
  const { webp, slot } = deskPictures.tape;
  return withVars({
    "--aa-slot": short(1 / (slot.bottom - slot.top)),
    "--aa-shape": short(webp.width / webp.height),
    "--aa-slot-x": short(1 - slot.x),
    "--aa-slot-y": short((slot.top + slot.bottom) / 2),
  });
})();

/** The name of the paper, and the lines it was read from. */
function Source({ answer, words }: { answer: Answer; words: ExampleWords }) {
  if (answer.outcome === "missing") return null;
  return (
    <>
      <span>{words.source}</span> <b>{words.sheets[answer.paper].name}</b>{" "}
      {answer.lines.map((line) => (
        <span key={line} className="aa-line">
          {words.line} <bdi>{line + 1}</bdi>{" "}
        </span>
      ))}
    </>
  );
}

/**
 * The desk of the assistant (AC-A1 to AC-A7). One reducer holds all of it, and
 * this file only draws it. `desk-show.ts` plays each answer in the lamp's time.
 */
export function DeskLive({
  market,
  words,
  children,
}: {
  /** Its dialect comes first. */
  market: Market;
  words: ExampleWords;
  /** The title and what stands under it. */
  children: ReactNode;
}) {
  const asks = asksFor(market);
  const [first] = asks;
  const root = useRef<HTMLElement>(null);
  const show = useRef<DeskShow | null>(null);
  const [desk, setDesk] = useState(() => openDesk(first));
  const [fitted, setFitted] = useState(0);
  const isReady = useMounted();

  useLayoutEffect(() => {
    if (!isReady || !root.current) return;
    // The show reads the desk between two steps, before React draws it.
    let now = openDesk(first);
    const own = startDesk(root.current, {
      act: (action) => {
        now = deskReducer(now, action);
        flushSync(() => setDesk(now));
      },
      read: () => now,
      onFit: () => setFitted((count) => count + 1),
    });
    show.current = own;
    return () => {
      own?.stop();
      show.current = null;
      // Next.js keeps a page it leaves, hidden, with its state. Coming back is
      // a new page view, so the example starts again.
      setDesk(openDesk(first));
    };
  }, [isReady, first]);

  const { run, away, front, tray, said, replied } = desk;
  const answer = answerTo(run);
  const reply = answerTo(replied);
  const from = Math.max(0, tray.length - slipPlaces.length);

  function askAgain() {
    root.current
      ?.querySelector<HTMLElement>(`input[value="${run.ask}"]`)
      ?.focus({ preventScroll: true });
    show.current?.ask(run.ask);
  }

  const askOf = (name: AskName) => {
    const { tongue, text, original } = words.asks[name];
    const isChosen = run.ask === name;
    const whole = answerTo({ ask: name, away: [] });
    return (
      <div key={name} className="aa-ask">
        <label>
          <input
            type="radio"
            name="aa-ask"
            value={name}
            checked={isChosen}
            onChange={() => show.current?.ask(name)}
            // The same message once more changes nothing for the browser.
            onClick={() => {
              if (isChosen) show.current?.ask(name);
            }}
          />
          <span className="aa-question">
            <Mixed text={text} />
          </span>
          <span className="aa-tongue">{tongue}</span>
          {original ? (
            <span className="aa-original" lang="ar" dir="rtl">
              <Mixed text={original} />
            </span>
          ) : null}
        </label>
        <div className="aa-ans">
          <p>
            <Mixed text={replyText(whole, words)} />
          </p>
          <p>
            <Source answer={whole} words={words} />
          </p>
        </div>
      </div>
    );
  };

  return (
    <section
      ref={root}
      className="aa-stage"
      data-tone="dark"
      aria-labelledby="service-title"
    >
      {children}
      <div className="aa-customer">
        <p className="aa-invite">{words.invite}</p>
        <p className="aa-hint">{words.hint}</p>
        <fieldset className="aa-asks">
          <legend className="sr-only">{words.messages}</legend>
          {asks.map(askOf)}
        </fieldset>
      </div>

      <div className="aa-desk">
        <h2 className="sr-only">{words.papers}</h2>
        <div className="aa-tabs" role="group" aria-label={words.papers}>
          {paperNames.map((name) => (
            <button
              key={name}
              type="button"
              data-tab={name}
              data-away={away.includes(name) || undefined}
              aria-current={(isReady && name === front) || undefined}
              onClick={() => show.current?.look(name)}
            >
              <span>{words.sheets[name].name}</span>
            </button>
          ))}
        </div>
        <ul className="aa-papers">
          {paperNames.map((name) => (
            <Paper
              key={name}
              name={name}
              words={words}
              marked={
                name === answer.paper ? answer.lines.slice(0, run.inked) : []
              }
              isReading={!run.isDone}
              isAway={away.includes(name)}
              isFront={name === front}
              isReady={isReady}
              fitted={fitted}
              onTake={() => show.current?.take(name)}
              onBack={() => show.current?.back(name)}
              onPull={({ nativeEvent }) =>
                show.current?.pull(nativeEvent, name)
              }
            />
          ))}
        </ul>
      </div>

      <div className="aa-fore">
        <div className="aa-reply">
          <div className="aa-slip" data-off={!run.isDone || undefined}>
            <h2>{words.reply}</h2>
            <div className="aa-room">
              <p>
                <Mixed text={replyText(reply, words)} />
              </p>
              <RoomFor texts={allReplies(words, asks)} />
            </div>
            <p className="aa-source">
              <Source answer={reply} words={words} />
            </p>
          </div>
          <div className="aa-status">
            <p className="aa-say" role="status" aria-live="polite">
              <Mixed text={sayText(said, run, words)} />
            </p>
            {canAskAgain(desk) ? (
              <button type="button" className="aa-again" onClick={askAgain}>
                {words.again}
              </button>
            ) : null}
          </div>
          <p className="aa-note">{words.note}</p>
        </div>
        <div className="aa-team">
          <h2>{words.team}</h2>
          <div className="aa-tray" style={insetsOf(deskPictures.tray.floor)}>
            <PictureFiles picture={deskPictures.tray} alt="" />
            <div className="aa-floor">
              {tray.length === 0 ? (
                <p className="aa-empty">{words.noSlips}</p>
              ) : (
                <ul className="aa-pile">
                  {tray.slice(from).map((slip) => {
                    const pass = passOf(answerTo(slip), words);
                    const place = slipPlaces[slip.id % slipPlaces.length];
                    return pass && place ? (
                      <li
                        key={slip.id}
                        style={withVars({
                          "--aa-turn": `${place.turn}deg`,
                          "--aa-x": `${place.x}px`,
                          "--aa-y": `${place.y}px`,
                        })}
                      >
                        <b>{pass.to}</b>
                        <p>
                          <Mixed text={pass.summary} />
                        </p>
                      </li>
                    ) : null;
                  })}
                </ul>
              )}
            </div>
          </div>
          <div className="aa-bell">
            <i className="aa-ring" />
            <PictureFiles picture={deskPictures.bell} alt="" />
          </div>
        </div>
      </div>

      <div className="aa-trace" style={printerVars}>
        <h2>{words.tape}</h2>
        <div className="aa-ribbon">
          <ol className="aa-tape">
            {answer.steps.slice(0, run.printed).map((step, i) => {
              const { name, detail } = stepText(step, answer, words);
              return (
                <li key={i}>
                  <b>{name}</b>
                  {detail ? (
                    <span>
                      <Mixed text={detail} />
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ol>
          {/* The tape before it runs out here (desk-moves.ts). */}
          <div className="aa-old-tape" aria-hidden="true" />
        </div>
        <div className="aa-printer" aria-hidden="true">
          <PictureFiles picture={deskPictures.tape} alt="" />
        </div>
      </div>

      <LampLight />
      <LampBody onGrab={({ nativeEvent }) => show.current?.grab(nativeEvent)} />
    </section>
  );
}
