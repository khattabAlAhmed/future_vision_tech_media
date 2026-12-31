"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import type { WorldStep } from "@/components/worlds/types";
import type { Side } from "@/lib/nav/nav";

import type { Box } from "../shared/pictures";
import { fill, withVars } from "./parts";
import {
  startStage,
  type StageEngine,
  type StageFilmFiles,
} from "./stage-engine";
import { Track } from "./track";
import type { StageWords } from "./words";

/** More steps than this stand in two rows, until the window is very wide. */
const oneRow = 6;

/**
 * The first screen (spec 0023.9, AC-I4 to AC-I9). The server sends it whole,
 * at rest on the finished piece. With a film and two steps or more, the handle,
 * the piece itself, a step and the button all move through the work.
 */
export function StageLive({
  side,
  film,
  box,
  steps,
  words,
  picture,
  children,
}: {
  side: Side;
  /** Null for a piece without a film: no track and no button. */
  film: StageFilmFiles | null;
  /** The piece itself inside its picture. */
  box: Box;
  steps: readonly WorldStep[];
  words: StageWords;
  /** The finished piece, from the server. */
  picture: ReactNode;
  /** The path, the title, the summary and the quote button. */
  children: ReactNode;
}) {
  const count = steps.length;
  const moves = film !== null && count > 1;
  const root = useRef<HTMLElement>(null);
  const engine = useRef<StageEngine | null>(null);
  const [stage, setStage] = useState(count);
  const [isPlaying, setIsPlaying] = useState(false);
  const [rested, setRested] = useState<number | null>(null);

  useEffect(() => {
    if (!root.current || !film || count < 2) return;
    engine.current = startStage(root.current, film, count, {
      onStage: setStage,
      onPlaying: setIsPlaying,
      onRest: setRested,
    });
    return () => {
      engine.current?.stop();
      engine.current = null;
      setStage(count);
      setIsPlaying(false);
    };
  }, [film, count]);

  const now = (number: number) =>
    fill(words.now, {
      n: number,
      m: count,
      title: steps[number - 1]?.title ?? "",
    });
  const [left, top, width, height] = box;

  return (
    <section
      ref={root}
      aria-labelledby="service-title"
      className="sv-stage"
      data-tone={side === "seen" ? "dark" : undefined}
      data-moves={moves || undefined}
      data-many={count > oneRow || undefined}
      style={withVars({
        "--cols": count,
        "--half": Math.ceil(count / 2),
        "--bx": left,
        "--by": top,
        "--bw": width,
        "--bh": height,
      })}
    >
      <div className="sv-words">{children}</div>
      <div className="sv-rig">
        {count > 0 ? (
          <div className="sv-bar">
            <h2 id="web-steps">{words.steps}</h2>
            {moves ? (
              <>
                <p className="sv-hint">{words.hint}</p>
                <button
                  type="button"
                  className="sv-play web-cut"
                  data-on={isPlaying || undefined}
                  onClick={() => engine.current?.play()}
                >
                  {isPlaying ? words.stop : words.play}
                </button>
              </>
            ) : null}
          </div>
        ) : null}
        <div className="sv-film">
          <div className="sv-shot">
            {picture}
            {moves ? <canvas className="sv-canvas" aria-hidden="true" /> : null}
          </div>
        </div>
        {moves ? (
          <Track
            side={side}
            count={count}
            stage={stage}
            name={words.slider}
            now={now(stage)}
            onPick={(next) => engine.current?.pick(next)}
          />
        ) : null}
      </div>
      {count > 0 ? (
        <ol className="sv-list" aria-labelledby="web-steps">
          {steps.map((step, i) => (
            <li
              key={step.key}
              aria-current={moves && stage === i + 1 ? "step" : undefined}
            >
              <b aria-hidden="true">{i + 1}</b>
              <h3>
                {moves ? (
                  <button
                    type="button"
                    onClick={() => engine.current?.press(i + 1)}
                  >
                    {step.title}
                  </button>
                ) : (
                  step.title
                )}
              </h3>
              {step.text ? <p>{step.text}</p> : null}
            </li>
          ))}
        </ol>
      ) : null}
      {moves ? (
        <p role="status" className="sr-only">
          {rested === null ? "" : now(rested)}
        </p>
      ) : null}
    </section>
  );
}
