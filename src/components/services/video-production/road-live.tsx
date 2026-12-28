"use client";

import { useLayoutEffect, useReducer, useRef } from "react";
import { flushSync } from "react-dom";

import { readLevel } from "@/components/motion/motion-store";
import { useMounted } from "@/components/motion/use-motion-level";
import type { Locale } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import type { Box, Picture } from "../shared/pictures";
import { Iso, percent, withVars } from "./parts";
import { shotPictures, type ShotPictures } from "./pictures";
import { startRoad, type RoadEngine } from "./road-engine";
import {
  firstAt,
  frameShapes,
  lastStage,
  newRoad,
  roadReducer,
  shotSeconds,
  sidesOf,
} from "./road-state";
import type { RoadWords, ShotWords } from "./words";

/** The café's name and its hours stand in the empty part of the last shot. */
function Title({ read, calm }: { read: string; calm: Box }) {
  const [name, ...rest] = read.split(". ");
  const [left, top, right, bottom] = calm;
  return (
    <p
      className="vp-words vp-title"
      style={{
        left: `${percent(left)}%`,
        top: `${percent(top)}%`,
        width: `${percent(right - left)}%`,
        height: `${percent(bottom - top)}%`,
      }}
    >
      <b>{name}</b> <span>{rest.join(". ")}</span>
    </p>
  );
}

/** One stage of the shot. Its own share of the frame comes from --vp-k. */
function Drawn({ stage, picture }: { stage: number; picture: Picture }) {
  return (
    <div className="vp-state" style={withVars({ "--vp-k": stage })}>
      <div>
        <PictureFiles picture={picture} alt="" />
      </div>
    </div>
  );
}

/** The final version. The canvas stays, whichever shot is on the table. */
function Final({
  shot,
  pictures,
  words,
  locale,
}: {
  shot: number;
  pictures: ShotPictures & { later?: Picture; calm?: Box; steam?: unknown };
  words: ShotWords;
  locale: Locale;
}) {
  const { final, later, calm, steam } = pictures;
  return (
    <div className="vp-state" style={withVars({ "--vp-k": lastStage })}>
      <div>
        <div className="vp-move">
          <PictureFiles key={shot} picture={final} alt="" />
          {later ? (
            <div className="vp-lit">
              <PictureFiles picture={later} alt="" />
            </div>
          ) : null}
          <canvas className="vp-steam" hidden={!steam} aria-hidden="true" />
        </div>
        {calm ? (
          <Title read={words.read} calm={calm} />
        ) : (
          <p key={shot} className="vp-words vp-sub">
            <span>
              <Iso text={words.read} locale={locale} />
            </span>
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * One shot in its four stages under one divider, the four shots, and the
 * advert itself (AC-V8). The reducer holds what is on the table, and
 * `road-engine.ts` moves it.
 */
export function RoadLive({
  locale,
  words,
}: {
  locale: Locale;
  words: RoadWords;
}) {
  const root = useRef<HTMLDivElement>(null);
  const engine = useRef<RoadEngine | null>(null);
  const shown = useRef({ frame: 0, shot: 0 });
  const [state, dispatch] = useReducer(roadReducer, newRoad);
  const isReady = useMounted();
  const { shot, stage, frame, isPlaying } = state;

  useLayoutEffect(() => {
    if (!root.current) return;
    const own = startRoad(root.current, {
      onPass: (to) => dispatch({ type: "pass", stage: to }),
      onHead: (at) => dispatch({ type: "head", at }),
      onRoll: (to) => flushSync(() => dispatch({ type: "roll", shot: to })),
      onEnd: () => dispatch({ type: "stop" }),
    });
    engine.current = own;
    return () => {
      own?.stop();
      engine.current = null;
      shown.current = { frame: 0, shot: 0 };
      // Coming back to the page is a new view, so the example starts again.
      dispatch({ type: "restart" });
    };
  }, []);

  useLayoutEffect(() => {
    const was = shown.current;
    shown.current = { frame, shot };
    engine.current?.cut(frame, shot, was.shot !== shot || was.frame === frame);
  }, [frame, shot]);

  useLayoutEffect(
    () => (isPlaying ? engine.current?.play() : undefined),
    [isPlaying],
  );

  function sendTo(at: number) {
    void engine.current?.glideTo(at);
    dispatch({ type: "head", at });
  }
  function choose(to: number) {
    // Tall and square exist only of the final version.
    void engine.current?.glideTo(lastStage);
    dispatch({ type: "frame", frame: to });
  }
  function press() {
    if (isPlaying) return dispatch({ type: "stop" });
    if (readLevel() !== "still") return dispatch({ type: "play" });
    void engine.current?.glideTo(lastStage);
    dispatch({ type: "step" });
  }

  const pictures = shotPictures[shot] ?? shotPictures[0];
  const script = words.shots[shot] ?? words.shots[0];

  return (
    <div
      ref={root}
      className="vp-table"
      style={withVars({
        "--vp-at": firstAt,
        "--vp-share": Number(sidesOf(firstAt).share.toFixed(4)),
      })}
    >
      <div
        className="vp-film"
        data-frame={frame}
        data-playing={isPlaying || undefined}
        onPointerDown={({ nativeEvent }) => {
          dispatch({ type: "stop" });
          engine.current?.grab(nativeEvent);
        }}
      >
        <div className="vp-picture">
          <div className="vp-state vp-script">
            <div>
              <p className="vp-number">
                {words.shot} <bdi>{shot + 1}</bdi>
              </p>
              <p className="vp-length">
                <bdi>{shotSeconds[shot]}</bdi> {words.seconds}
              </p>
              <h3>{script.name}</h3>
              <p className="vp-scene">{script.where}</p>
              <p>{script.see}</p>
              <p className="vp-read">
                <Iso text={script.read} locale={locale} />
              </p>
            </div>
          </div>
          <Drawn key={`draw-${shot}`} stage={1} picture={pictures.draw} />
          <Drawn key={`flat-${shot}`} stage={2} picture={pictures.flat} />
          <Final
            shot={shot}
            pictures={pictures}
            words={script}
            locale={locale}
          />
        </div>
        <i className="vp-split">
          <b />
        </i>
        <i className="vp-edge" />
        <i className="vp-edge" data-end="" />
        <i className="vp-clock">
          <i />
        </i>
      </div>

      <fieldset className="vp-shots">
        <legend className="sr-only">{words.shot}</legend>
        {words.shots.map(({ name }, i) => {
          const { final, later } = {
            later: undefined,
            ...(shotPictures[i] ?? shotPictures[0]),
          };
          return (
            <label key={name}>
              <input
                type="radio"
                name="vp-shot"
                value={i}
                checked={i === shot}
                onChange={() => dispatch({ type: "shot", shot: i })}
              />
              <span>
                <i>
                  <PictureFiles picture={later ?? final} alt="" />
                </i>
                <b>{name}</b>{" "}
                <small>
                  <bdi>{shotSeconds[i]}</bdi> {words.seconds}
                </small>
              </span>
            </label>
          );
        })}
      </fieldset>

      <div className="vp-track">
        <input
          type="range"
          min={0}
          max={lastStage}
          step={0.02}
          defaultValue={firstAt}
          autoComplete="off"
          aria-label={words.drag}
          aria-valuetext={words.stages[stage]}
          onChange={({ currentTarget }) => {
            const at = Number(currentTarget.value);
            engine.current?.moveTo(at);
            dispatch({ type: "head", at });
          }}
        />
        <ol>
          {words.stages.map((name, i) => (
            <li key={name}>
              <button
                type="button"
                data-on={i === stage || undefined}
                aria-current={(isReady && i === stage && "step") || undefined}
                onClick={() => sendTo(i)}
              >
                {name}
              </button>
            </li>
          ))}
        </ol>
      </div>
      <p className="vp-tell" role="status" aria-live="polite">
        {words.say[stage]}
      </p>
      <div className="vp-tools">
        <div>
          <button type="button" className="vp-play web-cut" onClick={press}>
            {isPlaying ? words.stop : words.play}
          </button>
          <span>{words.mute}</span>
        </div>
        <fieldset className="vp-shape">
          <legend>{words.format}</legend>
          {words.formats.map((name, i) => (
            <label key={name}>
              <input
                type="radio"
                name="vp-frame"
                value={i}
                checked={i === frame}
                onChange={() => choose(i)}
              />
              <span>
                <i
                  style={{ aspectRatio: (frameShapes[i] ?? [1, 1]).join("/") }}
                />
                {name}
              </span>
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  );
}
