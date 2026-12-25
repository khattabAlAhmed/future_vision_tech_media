"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useLevel } from "@/components/motion/use-motion-level";
import type { Direction } from "@/lib/i18n/editions";

import { usePageState } from "./page-state-provider";
import { stageLayers, type StageLayer } from "./pose";
import {
  startStage,
  wholeView,
  type StageEngine,
  type StageView,
} from "./stage-engine";
import type { StageWords } from "./words";

/** A layer with its thickness and its four brass nuts. */
function Plate({
  layer,
  isInert = false,
  children,
}: {
  layer: StageLayer;
  isInert?: boolean;
  children?: ReactNode;
}) {
  return (
    <div
      className={`ws-plate ws-plate-${layer}`}
      data-layer={layer}
      data-index={stageLayers.indexOf(layer)}
      data-when-open={layer === "dashboard" || undefined}
      data-tone={layer === "dashboard" ? "light" : undefined}
      inert={isInert}
    >
      <div className="ws-face web-cut">{children}</div>
      {["edge", "edge", "edge", "nut", "nut", "nut", "nut"].map((kind, i) => (
        <i key={i} aria-hidden="true" className={`ws-${kind}`} />
      ))}
    </div>
  );
}

export interface StageLiveProps {
  dir: Direction;
  /** The pictures of the turn, loaded only when the handle is touched. */
  turnSrc: string;
  words: Pick<
    StageWords,
    "pull" | "back" | "states" | "all" | "hint" | "layers"
  >;
  /** The page itself, and what each other layer holds. */
  content: ReactNode;
  picture: ReactNode;
  design: ReactNode;
  dashboard: ReactNode;
  search: ReactNode;
}

/**
 * The first screen (AC-W1 to AC-W4). The markup is the finished page; the
 * movement is in stage-engine.ts, which writes on the elements itself.
 */
export function StageLive({
  dir,
  turnSrc,
  words,
  content,
  picture,
  design,
  dashboard,
  search,
}: StageLiveProps) {
  const root = useRef<HTMLElement>(null);
  const engine = useRef<StageEngine | null>(null);
  const [{ isOpen, focus }, setView] = useState<StageView>(wholeView);
  const { ground } = usePageState().published;
  const level = useLevel();

  useEffect(() => {
    if (!root.current) return;
    const { motion } = document.documentElement.dataset;
    const stage = startStage(root.current, {
      dir,
      turnSrc,
      level: motion === "full" || motion === "still" ? motion : "light",
      onView: setView,
    });
    engine.current = stage;
    return () => {
      stage?.stop();
      engine.current = null;
      setView(wholeView);
    };
  }, [dir, turnSrc]);
  useEffect(() => engine.current?.setLevel(level), [level]);

  /** While the page is apart, only the layer in front can be used. */
  const isBehind = (layer: StageLayer) =>
    isOpen && focus !== null && focus !== layer;

  return (
    <section
      ref={root}
      aria-labelledby="service-title"
      className="ws-stage"
      data-open={isOpen || undefined}
      data-ground={ground}
    >
      <div className="ws-cam">
        <div className="ws-rig">
          <div aria-hidden="true" className="ws-floor" />
          <Plate layer="search" isInert={isOpen && focus !== "search"}>
            {search}
          </Plate>
          <Plate layer="dashboard" isInert={!isOpen || isBehind("dashboard")}>
            {dashboard}
          </Plate>
          <Plate layer="design">{design}</Plate>
          <Plate layer="content" />
          <div className="ws-flow">
            <div
              className="ws-say"
              data-layer="content"
              inert={isBehind("content")}
            >
              {content}
            </div>
            <div className="ws-picture" data-layer="design" data-part="picture">
              {picture}
            </div>
          </div>
          {[0, 1, 2, 3].map((rod) => (
            <i key={rod} aria-hidden="true" className="ws-rod" />
          ))}
          {[0, 1, 2].map((wire) => (
            <i key={wire} aria-hidden="true" className="ws-wire" />
          ))}
        </div>
      </div>

      <div className="ws-deck">
        <div
          role="group"
          aria-label={words.all}
          className="ws-tabs"
          data-when-open=""
        >
          {stageLayers.map((layer) => (
            <button
              key={layer}
              type="button"
              className="font-display font-bold whitespace-nowrap"
              aria-pressed={focus === layer}
              onClick={() =>
                engine.current?.show({
                  isOpen: true,
                  focus: focus === layer ? null : layer,
                })
              }
            >
              {words.layers[layer].title}
            </button>
          ))}
        </div>
        <p className="ws-tell" aria-live="polite">
          {focus ? words.layers[focus].text : words.hint}
        </p>
        <div className="web-lever ws-lever">
          <input
            type="range"
            min={0}
            max={100}
            defaultValue={0}
            className="web-lever-input"
            aria-label={words.pull}
            aria-valuetext={isOpen ? words.states.apart : words.states.whole}
          />
          <span className="web-lever-rail" aria-hidden="true" />
          <span className="web-lever-knob" aria-hidden="true" />
          <span className="ws-pull" aria-hidden="true">
            {words.pull}
          </span>
          <button
            type="button"
            className="ws-back"
            data-when-open=""
            onClick={() => engine.current?.show(wholeView)}
          >
            {words.back}
          </button>
        </div>
      </div>

      {/* The same four lines for whoever cannot take the page apart. */}
      <dl className="ws-notes">
        {stageLayers.map((layer) => (
          <div key={layer}>
            <dt className="font-bold">{words.layers[layer].title}</dt>
            <dd>{words.layers[layer].text}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
