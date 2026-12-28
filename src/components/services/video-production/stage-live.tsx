"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";

import { buttonStyles } from "@/components/ui/button-styles";
import { FacetLayer } from "@/components/ui/facet-layer";
import type { Locale } from "@/lib/i18n/editions";

import { PictureFiles } from "../shared/picture-files";
import { kelvin, lightOf, screenColor, warmthTrack } from "./light";
import { background, fill, Iso, percent, withVars } from "./parts";
import {
  lensNames,
  looksPicture,
  planPictures,
  stagePictures,
  type LensName,
} from "./pictures";
import { isOnRail, roundPlan, unwind } from "./plan-hand";
import { phoneScreen } from "./screen";
import {
  firstShot,
  lampRange,
  lookNames,
  mostTakes,
  newShot,
  placeOf,
  shotReducer,
  type Directed,
  type Shot,
  type ShotAction,
} from "./shot-state";
import { startStage, type Stage } from "./stage-engine";
import type { StageWords } from "./words";

/** How slowly the picture's lamp follows, in seconds. */
const weights = {
  keys: 0.09,
  hand: 0.03,
  reach: 0.13,
  late: 0.08,
  again: 0.15,
};

/**
 * A hand that takes the lamp needs no focus ring. `focusVisible` is newer than
 * the types of TypeScript 5.
 */
const quietly: FocusOptions & { focusVisible?: boolean } = {
  preventScroll: true,
  focusVisible: false,
};

function sayText({ said, shot, takes }: Directed, { say }: StageWords): string {
  switch (said) {
    case "lens":
      return say.lens[shot.lens];
    case "look":
      return say.look[shot.look];
    case "taken":
      return fill(say.taken, takes.length);
    default:
      return say[said];
  }
}

/** The finished first frame. A phone loads its own and not the wide one. */
function Still() {
  const { wide, phone } = stagePictures;
  const { width, height } = phone.webp;
  return (
    <picture>
      <source
        media={phoneScreen}
        type="image/avif"
        srcSet={phone.avif.src}
        width={width}
        height={height}
      />
      <source
        media={phoneScreen}
        srcSet={phone.webp.src}
        width={width}
        height={height}
      />
      <source type="image/avif" srcSet={wide.avif.src} />
      <img
        src={wide.webp.src}
        width={wide.webp.width}
        height={wide.webp.height}
        alt=""
        fetchPriority="high"
        draggable={false}
      />
    </picture>
  );
}

/** The lamp on its rail, or its shadow on the table. */
function Arm({ kind }: { kind: "lamp" | "shadow" }) {
  const { plan, lamp, shadow } = planPictures;
  const [x, y] = lamp.pivot;
  // It turns round the glass, so it is placed from there, in the plan's width.
  const place = {
    width: `${percent(lamp.size)}cqw`,
    left: `${percent(-x * lamp.size)}cqw`,
    top: `${percent(-plan.rail - y * lamp.size)}cqw`,
  };
  const [aside, down] = shadow.offset;
  return (
    <i
      className="vp-arm"
      data-kind={kind}
      style={withVars(
        { "--vp-deg": `${firstShot.deg}deg` },
        kind === "shadow"
          ? { translate: `${percent(aside)}cqw ${percent(down)}cqw` }
          : undefined,
      )}
    >
      <b style={place}>
        <PictureFiles
          picture={kind === "lamp" ? lamp : shadow}
          alt=""
          when="now"
        />
      </b>
    </i>
  );
}

/** The small picture of a kept shot. It is drawn one time. */
function Print({
  shot,
  draw,
}: {
  shot: Shot;
  draw: (target: HTMLCanvasElement, shot: Shot) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const isDrawn = useRef(false);
  useEffect(() => {
    if (!canvas.current || isDrawn.current) return;
    isDrawn.current = true;
    draw(canvas.current, shot);
  }, [draw, shot]);
  return <canvas ref={canvas} width={300} height={126} aria-hidden="true" />;
}

/**
 * The frame, the plan and the controls (AC-V2 to AC-V6). One reducer holds
 * what the visitor chose, this file draws it, and `stage-engine.ts` moves the
 * light after it.
 */
export function StageLive({
  locale,
  words,
  plain,
  children,
}: {
  locale: Locale;
  words: StageWords;
  /** The same in words, shown only without code. */
  plain: ReactNode;
  /** The title and what stands beside it. */
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const range = useRef<HTMLInputElement>(null);
  const stage = useRef<Stage | null>(null);
  const weight = useRef<number>(undefined);
  /** The hand on the lamp: how far beside it, and if the lamp is not there yet. */
  const hand = useRef<{ off: number; isReaching: boolean } | null>(null);
  const [state, dispatch] = useReducer(shotReducer, newShot);
  const [hasGraphics, setHasGraphics] = useState(true);
  const [waiting, setWaiting] = useState<LensName | null>(null);
  const [isHeld, setIsHeld] = useState(false);
  const { shot, takes, isTouched } = state;

  useLayoutEffect(() => {
    if (!root.current) return;
    const own = startStage(root.current, {
      onGraphics: setHasGraphics,
      onWait: setWaiting,
    });
    stage.current = own;
    return () => {
      own?.stop();
      stage.current = null;
      hand.current = null;
      // Next.js keeps a page it leaves, hidden, with its state. Coming back is
      // a new page view, so the example starts again.
      dispatch({ type: "restart" });
      setWaiting(null);
      setIsHeld(false);
    };
  }, []);

  useLayoutEffect(() => {
    if (shot !== firstShot) stage.current?.aim(shot, weight.current);
    weight.current = undefined;
  }, [shot]);

  const print = useCallback(
    (target: HTMLCanvasElement, kept: Shot) =>
      stage.current?.print(target, kept),
    [],
  );
  function act(action: ShotAction, slowness?: number) {
    weight.current = slowness;
    dispatch(action);
  }

  function take() {
    if (takes.length < mostTakes) stage.current?.flash();
    act({ type: "take" });
  }
  function drop(id: number) {
    const next = takes.find((each) => each.id !== id);
    root.current
      ?.querySelector<HTMLElement>(
        next ? `[data-drop="${next.id}"]` : ".vp-take",
      )
      ?.focus({ preventScroll: true });
    act({ type: "drop", id });
  }

  /* The lamp is dragged round its rail, and only from there. */
  function handAt({ clientX, clientY, currentTarget }: PointerEvent) {
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    return roundPlan((clientX - left) / width, (clientY - top) / height);
  }
  function onDown(event: PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const { deg, far } = handAt(event);
    if (!isOnRail(far)) return;
    event.preventDefault();
    event.currentTarget.setPointerCapture(event.pointerId);
    const off = unwind(deg, shot.deg) - shot.deg;
    const isNear = Math.abs(off) < 24;
    hand.current = { off: isNear ? off : 0, isReaching: !isNear };
    setIsHeld(true);
    act(
      { type: "lamp", deg: isNear ? shot.deg : shot.deg + off },
      isNear ? weights.hand : weights.reach,
    );
    range.current?.focus(quietly);
  }
  function onMove(event: PointerEvent<HTMLDivElement>) {
    const held = hand.current;
    if (!held) return;
    const deg = unwind(handAt(event).deg - held.off, shot.deg);
    if (Math.abs(deg - shot.deg) >= 100) return;
    const lamp = stage.current?.lampNow() ?? shot.deg;
    if (Math.abs(lamp - shot.deg) < 6) held.isReaching = false;
    act({ type: "lamp", deg }, held.isReaching ? weights.late : weights.hand);
  }
  function onUp() {
    hand.current = null;
    setIsHeld(false);
  }

  const place = words.places[placeOf(shot.deg)];
  const [warm, cool] = words.ends;
  const { plan } = planPictures;

  return (
    <section
      ref={root}
      className="vp-stage"
      data-tone="dark"
      data-door="seen"
      data-touched={isTouched || undefined}
      data-still={!hasGraphics || undefined}
      aria-labelledby="service-title"
    >
      {children}
      <div className="vp-show">
        <div className="vp-monitor">
          <Still />
          <canvas aria-hidden="true" />
          <i className="vp-bar" />
          <i className="vp-bar" data-low="" />
          <i className="vp-flash" />
        </div>
        <p className="vp-say" role="status" aria-live="polite">
          <span>
            <Iso
              // Without graphics the frame cannot follow the lamp.
              text={hasGraphics ? sayText(state, words) : words.say.still}
              locale={locale}
            />
          </span>
        </p>
      </div>

      <div className="vp-rig">
        <h2>{words.try}</h2>
        <div
          className="vp-plan"
          role="group"
          aria-label={words.plan}
          data-held={isHeld || undefined}
          style={withVars({
            "--vp-x": `${percent(plan.center[0])}%`,
            "--vp-y": `${percent(plan.center[1])}%`,
          })}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
        >
          <PictureFiles picture={plan} alt="" when="now" />
          <canvas aria-hidden="true" />
          <Arm kind="shadow" />
          <Arm kind="lamp" />
          {/* Its start is the left of the picture in both languages. */}
          <input
            ref={range}
            type="range"
            dir="ltr"
            min={lampRange.min}
            max={lampRange.max}
            step={1}
            value={Math.round(shot.deg)}
            aria-label={words.lamp}
            aria-valuetext={place}
            autoComplete="off"
            onChange={(event) =>
              act(
                { type: "lamp", deg: Number(event.currentTarget.value) },
                weights.keys,
              )
            }
          />
        </div>
        <p className="vp-place">
          <span className="vp-hint">{words.hint}</span>
          <span className="vp-where">
            {words.lamp} <b>{place}</b>
          </span>
        </p>
      </div>

      <div className="vp-desk">
        <div className="vp-heat">
          <label htmlFor="vp-kelvin">{words.kelvin}</label>
          <input
            type="range"
            id="vp-kelvin"
            min={kelvin.min}
            max={kelvin.max}
            step={kelvin.step}
            value={shot.kelvin}
            aria-valuetext={`${shot.kelvin} ${words.unit}`}
            autoComplete="off"
            style={withVars({
              "--vp-track": warmthTrack,
              "--vp-light": `rgb(${screenColor(lightOf(shot.kelvin))})`,
            })}
            onChange={(event) =>
              act({
                type: "kelvin",
                kelvin: Number(event.currentTarget.value),
              })
            }
          />
          <p>
            <span>{warm}</span>
            <span>{cool}</span>
          </p>
        </div>
        <fieldset
          className="vp-lens"
          data-turn={lensNames.indexOf(shot.lens)}
          hidden={!hasGraphics}
        >
          <legend>{words.lens}</legend>
          <div>
            {lensNames.map((lens) => (
              <label
                key={lens}
                data-wait={waiting === lens || undefined}
                onPointerEnter={({ pointerType }) => {
                  if (pointerType === "mouse") stage.current?.warmUp(lens);
                }}
              >
                <input
                  type="radio"
                  name="vp-lens"
                  value={lens}
                  checked={lens === shot.lens}
                  onChange={() => act({ type: "lens", lens })}
                />
                <span>
                  <b>
                    <bdi>{lens}</bdi>
                    <small> {words.mm}</small>
                  </b>{" "}
                  <em>{words.lenses[lens]}</em>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset
          className="vp-look"
          hidden={!hasGraphics}
          style={withVars({ "--vp-looks": background(looksPicture) })}
        >
          <legend>{words.look}</legend>
          <div>
            {lookNames.map((look, i) => (
              <label key={look}>
                <input
                  type="radio"
                  name="vp-look"
                  value={look}
                  checked={look === shot.look}
                  onChange={() => act({ type: "look", look })}
                />
                <span>
                  <i style={withVars({ "--vp-n": i })}>
                    <canvas
                      width={looksPicture.webp.width / looksPicture.cells}
                      height={looksPicture.webp.height}
                      aria-hidden="true"
                    />
                  </i>
                  {words.looks[look]}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      </div>

      <div className="vp-keep" hidden={!hasGraphics}>
        <button
          type="button"
          className={`${buttonStyles({ size: "lg" })} vp-take`}
          onClick={take}
        >
          <FacetLayer />
          <span>{words.take}</span>
        </button>
        <div
          className="vp-takes"
          role="group"
          aria-label={words.takes}
          data-some={takes.length > 0 || undefined}
        >
          <ol>
            {Array.from({ length: mostTakes }, (_, i) => {
              const kept = takes[i];
              return kept ? (
                <li key={kept.id}>
                  <button
                    type="button"
                    className="vp-again"
                    aria-label={fill(words.again, i + 1)}
                    onClick={() =>
                      act({ type: "again", id: kept.id }, weights.again)
                    }
                  >
                    <Print shot={kept.shot} draw={print} />
                  </button>
                  <button
                    type="button"
                    className="vp-drop"
                    data-drop={kept.id}
                    aria-label={fill(words.drop, i + 1)}
                    onClick={() => drop(kept.id)}
                  />
                </li>
              ) : (
                <li key={`empty-${i}`} aria-hidden="true" />
              );
            })}
          </ol>
          <p>{words.empty}</p>
        </div>
      </div>
      <p className="vp-note">{words.note}</p>
      {plain}
    </section>
  );
}
