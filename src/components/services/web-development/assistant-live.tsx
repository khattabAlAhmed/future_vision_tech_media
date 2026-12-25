"use client";

import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { useLevel, useMounted } from "@/components/motion/use-motion-level";
import type { Direction } from "@/lib/i18n/editions";

import type { Sample } from "./sample";
import { sampleAddress, sampleFacts, type SampleFact } from "./sample-parts";
import { wireBetween } from "./wires";
import type { AssistantWords } from "./words";

interface AssistantLiveProps {
  dir: Direction;
  words: Omit<AssistantWords, "title" | "text" | "note" | "does">;
  questions: Sample["questions"];
  facts: Sample["site"]["facts"];
  /** The top of the roastery's sheet: its sign, name and picture. */
  sign: ReactNode;
}

/** Its place in the row, so the wires and the facts come one after another. */
const inTurn = (index: number) => ({ "--n": index }) as CSSProperties;

/** Three questions, their answers, and the facts they came from. */
export function AssistantLive({
  dir,
  words,
  questions,
  facts,
  sign,
}: AssistantLiveProps) {
  const id = useId();
  const talk = useRef<HTMLDivElement>(null);
  const leaf = useRef<HTMLDivElement>(null);
  const wires = useRef<SVGSVGElement>(null);
  const [asked, setAsked] = useState(0);
  const [canRead, setCanRead] = useState(true);
  const [near, setNear] = useState<SampleFact>();
  const [wasSeen, setWasSeen] = useState(false);
  const level = useLevel();
  const isMounted = useMounted();
  // Only `full` waits for the visitor to arrive and then draws the wires in.
  const isLive = wasSeen || (isMounted && level !== "full");
  const isDrawn = isLive && canRead;
  const claims = (questions[asked]?.answer ?? []).flatMap((piece) =>
    typeof piece === "string" ? [] : [piece.from],
  );

  useLayoutEffect(() => {
    drawWires(talk.current, wires.current, dir);
  }, [asked, canRead, level, dir]);

  // Everything that can move an end of a wire. The loop runs only while the
  // sheet is really moving, so nothing runs at rest or off the screen.
  useEffect(() => {
    const sheet = leaf.current;
    if (!talk.current || !sheet) return;
    let frame = 0;
    const step = () => {
      drawWires(talk.current, wires.current, dir);
      const isMoving = sheet.getAnimations({ subtree: true }).length > 0;
      frame = isMoving ? requestAnimationFrame(step) : 0;
    };
    const follow = () => {
      frame ||= requestAnimationFrame(step);
    };
    const resized = new ResizeObserver(follow);
    resized.observe(talk.current);
    sheet.addEventListener("transitionrun", follow);
    document.fonts.addEventListener("loadingdone", follow);
    return () => {
      cancelAnimationFrame(frame);
      resized.disconnect();
      sheet.removeEventListener("transitionrun", follow);
      document.fonts.removeEventListener("loadingdone", follow);
    };
  }, [dir]);

  useEffect(() => {
    const element = talk.current;
    const sheet = leaf.current;
    if (level !== "full" || !element || !sheet) return;

    const arrived = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        setWasSeen(true);
        arrived.disconnect();
      },
      { rootMargin: "0px 0px -35% 0px" },
    );
    arrived.observe(element);

    const lean = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = element.getBoundingClientRect();
      const x = (event.clientX - box.left) / box.width - 0.5;
      const y = (event.clientY - box.top) / box.height - 0.5;
      sheet.style.setProperty("--ww-x", x.toFixed(3));
      sheet.style.setProperty("--ww-y", y.toFixed(3));
    };
    element.addEventListener("pointermove", lean);
    return () => {
      arrived.disconnect();
      element.removeEventListener("pointermove", lean);
      sheet.style.removeProperty("--ww-x");
      sheet.style.removeProperty("--ww-y");
    };
  }, [level]);

  return (
    <div ref={talk} className="ww-talk" data-reads={canRead || undefined}>
      <div className="ww-chat">
        {/* What a question or the switch brings in is read out here, once. */}
        <div aria-live="polite">
          {questions.map(({ question, answer, unread }, index) => (
            <div
              key={question}
              className="ww-answer"
              data-on={index === asked || undefined}
            >
              <p className="ww-who">{words.asks}</p>
              <blockquote>{question}</blockquote>
              <p className="ww-who">{words.says}</p>
              <p className="ww-reply ww-found">
                {answer.map((piece) =>
                  typeof piece === "string" ? (
                    `${piece} `
                  ) : (
                    <span
                      key={piece.from}
                      className="ww-claim"
                      data-claim={piece.from}
                      onPointerEnter={() => setNear(piece.from)}
                      onPointerLeave={() => setNear(undefined)}
                    >
                      {`${piece.text} `}
                    </span>
                  ),
                )}
              </p>
              <p className="ww-reply ww-unread">{unread}</p>
              <p className="ww-source ww-found">
                {words.source} <bdi dir="ltr">{sampleAddress}</bdi>
              </p>
            </div>
          ))}
        </div>
        <div className="ww-asks" role="group" aria-labelledby={`${id}pick`}>
          <p id={`${id}pick`} className="ww-who">
            {words.pick}
          </p>
          {questions.map(({ question }, index) => (
            <button
              key={question}
              type="button"
              aria-pressed={index === asked}
              onClick={() => setAsked(index)}
            >
              {question}
            </button>
          ))}
        </div>
      </div>

      <div className="ww-desk">
        <div ref={leaf} className="ww-leaf ww-skin">
          {sign}
          {/* Inside pictures the facts are blank: nothing sees or reads them. */}
          <dl className="ww-facts" aria-hidden={!canRead}>
            {sampleFacts.map((fact) => {
              const index = claims.indexOf(fact);
              return (
                <div
                  key={fact}
                  data-fact={fact}
                  data-lit={(isDrawn && index >= 0) || undefined}
                  data-near={(isDrawn && fact === near) || undefined}
                  style={index > 0 ? inTurn(index) : undefined}
                >
                  <dt>{facts[fact].name}</dt>
                  <dd>{facts[fact].text}</dd>
                </div>
              );
            })}
          </dl>
        </div>
        <div className="ww-written">
          <p id={`${id}written`}>{words.written}</p>
          <button
            type="button"
            role="switch"
            aria-checked={canRead}
            aria-labelledby={`${id}written ${id}readable`}
            className="ww-switch"
            onClick={() => setCanRead(!canRead)}
          >
            <span>{words.inPictures}</span>
            <span className="ww-switch-rail">
              <span className="web-lever-knob" />
            </span>
            <span id={`${id}readable`}>{words.readable}</span>
          </button>
        </div>
      </div>

      <svg
        ref={wires}
        className="ww-wires"
        data-drawn={isDrawn || undefined}
        aria-hidden="true"
      >
        {claims.map((fact, index) => (
          // A new question brings new wires, so they draw in again.
          <g key={`${asked}-${fact}`} style={inTurn(index)}>
            <path pathLength={1} className="ww-wire-shadow" />
            <path pathLength={1} />
            <circle r={6} />
          </g>
        ))}
      </svg>
    </div>
  );
}

/**
 * Lays each wire between its phrase and its fact, where they are right now. A
 * hidden answer has no place on the screen, so its wires keep their shape while
 * they draw back. Under 900 wide the wires are not shown at all.
 */
function drawWires(
  talk: HTMLElement | null,
  wires: SVGSVGElement | null,
  dir: Direction,
): void {
  if (!talk || !wires || wires.getClientRects().length === 0) return;
  const area = talk.getBoundingClientRect();
  talk
    .querySelectorAll<HTMLElement>("[data-on] [data-claim]")
    .forEach((phrase, index) => {
      const line = [...phrase.getClientRects()].at(-1);
      const fact = talk.querySelector(`[data-fact="${phrase.dataset.claim}"]`);
      const wire = wires.children[index];
      if (!line || !fact || !wire) return;
      const { path, end } = wireBetween(
        line,
        fact.getBoundingClientRect(),
        area,
        dir,
      );
      for (const part of wire.querySelectorAll("path")) {
        part.setAttribute("d", path);
      }
      const pin = wire.querySelector("circle");
      pin?.setAttribute("cx", String(end.x));
      pin?.setAttribute("cy", String(end.y));
    });
}
