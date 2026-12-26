"use client";

import { useLayoutEffect, useRef, useState, type PointerEvent } from "react";

import { PictureFiles } from "../shared/picture-files";
import { imageSet, insetsOf, Mixed } from "./parts";
import { paperPictures } from "./pictures";
import { fixedPaper, livePaper, type PaperName } from "./showroom";
import type { ExampleWords } from "./words";

/** One stroke of the marker, as a place on its line of the paper. */
interface Stroke {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Two rows are one when their tops are nearer than this. */
const sameRow = 9;

/** One stroke for each row that a line of words takes on the paper. */
function strokesOn(line: HTMLElement): Stroke[] {
  const text = line.querySelector("span");
  if (!text) return [];
  const origin = line.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(text);
  const rows: { left: number; right: number; top: number; height: number }[] =
    [];
  for (const { left, right, top, height } of range.getClientRects()) {
    const row = rows.find((other) => Math.abs(other.top - top) < sameRow);
    if (!row) {
      rows.push({ left, right, top, height });
      continue;
    }
    row.left = Math.min(row.left, left);
    row.right = Math.max(row.right, right);
  }
  // The marker goes a little past the words on every side.
  return rows.map(({ left, right, top, height }) => ({
    left: left - origin.left - 5,
    top: top - origin.top - 1,
    width: right - left + 10,
    height: height + 2,
  }));
}

/** A stroke that is drawn while the assistant reads, or that is just there. */
function Marker({ stroke, isNew }: { stroke: Stroke; isNew: boolean }) {
  const [isDrawn] = useState(isNew);
  return (
    <i className="aa-stroke" data-drawn={isDrawn || undefined} style={stroke} />
  );
}

/**
 * A line of a paper. The answer is marked by hand, row by row, once the rows
 * can be measured. Until then CSS gives it a plain ground.
 */
function Line({
  text,
  isMarked,
  isReading,
  fitted,
}: {
  text: string;
  isMarked: boolean;
  isReading: boolean;
  /** Changes when the desk has another size, so the rows may be others. */
  fitted: number;
}) {
  const line = useRef<HTMLLIElement>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  useLayoutEffect(() => {
    if (isMarked && line.current) setStrokes(strokesOn(line.current));
  }, [isMarked, fitted]);
  const drawn = isMarked ? strokes : [];
  return (
    <li
      ref={line}
      data-marked={isMarked || undefined}
      data-inked={drawn.length > 0 || undefined}
    >
      <span>
        <Mixed text={text} />
      </span>
      {drawn.map((stroke, i) => (
        <Marker key={i} stroke={stroke} isNew={isReading} />
      ))}
    </li>
  );
}

/**
 * One paper on the desk (AC-A1, AC-A3), with its empty place under it. The
 * assistant's instructions are fixed. Every other paper can be taken away.
 */
export function Paper({
  name,
  words,
  marked,
  isReading,
  isAway,
  isFront,
  isReady,
  fitted,
  onTake,
  onBack,
  onPull,
}: {
  name: PaperName;
  words: ExampleWords;
  /** The lines that are marked, from 0. */
  marked: readonly number[];
  isReading: boolean;
  isAway: boolean;
  /** On a phone, on top of the pile. */
  isFront: boolean;
  /** The page is awake, and the paper can be moved. */
  isReady: boolean;
  fitted: number;
  onTake: () => void;
  onBack: () => void;
  onPull: (event: PointerEvent) => void;
}) {
  const picture = paperPictures[name];
  const sheet = words.sheets[name];
  const isFixed = name === fixedPaper;
  const isLive = name === livePaper;
  return (
    <li
      className="aa-paper"
      data-paper={name}
      data-away={isAway || undefined}
      data-front={isFront || undefined}
      style={insetsOf(picture.text)}
    >
      <div className="aa-gone" aria-hidden="true">
        <i style={{ maskImage: imageSet(picture) }} />
      </div>
      <div
        className="aa-sheet"
        onPointerDown={(event) => {
          const { target } = event;
          if (target instanceof Element && !target.closest("button"))
            onPull(event);
        }}
      >
        <PictureFiles
          picture={picture}
          alt=""
          when={isFront ? "first" : "now"}
        />
        <div className="aa-text">
          <h3>{sheet.name}</h3>
          <ol>
            {sheet.lines.map((text, i) => (
              <Line
                key={text}
                text={text}
                isMarked={marked.includes(i)}
                isReading={isReading}
                fitted={fitted}
              />
            ))}
          </ol>
        </div>
        {isFixed || isLive ? (
          <p className="aa-kind">{isFixed ? words.fixed : words.live}</p>
        ) : null}
        {isFixed ? null : (
          <button
            type="button"
            className="aa-take"
            aria-label={`${words.take}: ${sheet.name}`}
            onClick={onTake}
          >
            <span>{words.take}</span>
          </button>
        )}
      </div>
      {isReady && !isFixed ? (
        <div className="aa-hole">
          <p>{words.gone}</p>
          <button
            type="button"
            className="aa-back"
            aria-label={`${words.back}: ${sheet.name}`}
            onClick={onBack}
          >
            {words.back}
          </button>
        </div>
      ) : null}
    </li>
  );
}
