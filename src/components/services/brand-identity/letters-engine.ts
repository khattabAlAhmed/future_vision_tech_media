import type { Locale } from "@/lib/i18n/editions";

import { circle, nameIn } from "./names";

// Where the two words stand while one is laid over the other (spec 0023.6,
// AC-B7). They are moved with transforms, straight on their elements. The
// guides behind the letters never move, so every place is measured from them.

/** The part of its own units that each word is drawn in. */
export const board = { top: -2.52, height: 3.72, ar: 4.42, en: 6.62 } as const;
/** The room between a word and the side of its part. */
const margin = 0.1;

/** Where a word stands in its part: Arabic at the end, English at the start. */
export function startOf(locale: Locale, stroke: number): number {
  if (locale === "en") return margin + stroke / 2;
  const { width } = nameIn.ar(stroke);
  return board.ar - margin - stroke / 2 - (width - stroke);
}

/** The middle of the shared circle, in the units of the word's own part. */
export const sharedCircle = (locale: Locale, stroke: number) => ({
  x: startOf(locale, stroke) + nameIn[locale](stroke).shared,
  y: circle.y,
});

export interface Slide {
  /** How far the English word has moved, and the Arabic one, in pixels. */
  x: number;
  y: number;
  arabic: number;
}
export const atHome: Slide = { x: 0, y: 0, arabic: 0 };

export interface LettersRoom {
  /** The board, with its two parts and the words in them. */
  board: HTMLElement;
  arabic: { guides: Element; word: SVGElement };
  english: { guides: Element; word: SVGElement };
}

const unitOf = ({ english }: LettersRoom) =>
  english.guides.getBoundingClientRect().width / board.en;

/** How far the English word goes until its first a lies on the waw. */
function wayToWaw(room: LettersRoom, stroke: number) {
  const from = room.english.guides.getBoundingClientRect();
  const to = room.arabic.guides.getBoundingClientRect();
  const unit = unitOf(room);
  const across = sharedCircle("ar", stroke).x - sharedCircle("en", stroke).x;
  return { x: to.left - from.left + across * unit, y: to.top - from.top };
}

/**
 * One word on the other. If the English word then leaves the board, both of
 * them move along together until it stands inside again.
 */
export function laidSlide(room: LettersRoom, stroke: number): Slide {
  const way = wayToWaw(room, stroke);
  const unit = unitOf(room);
  const edge =
    room.board.getBoundingClientRect().right -
    parseFloat(getComputedStyle(room.board).paddingRight);
  const start = room.english.guides.getBoundingClientRect().left;
  const end = start + way.x + (nameIn.en(stroke).width + margin) * unit;
  const back = Math.min(0, edge - end);
  return { x: way.x + back, y: way.y, arabic: back };
}

const transformOf = (x: number, y: number) =>
  `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;

/** Puts both words in their places, over some milliseconds or at once. */
export function moveWords(
  { arabic, english }: LettersRoom,
  slide: Slide,
  duration = 0,
): void {
  for (const [word, to] of [
    [english.word, transformOf(slide.x, slide.y)],
    [arabic.word, transformOf(slide.arabic, 0)],
  ] as const) {
    const from = getComputedStyle(word).transform;
    word.style.transform = to;
    for (const running of word.getAnimations()) running.cancel();
    if (duration)
      word.animate([{ transform: from }, { transform: to }], {
        duration,
        easing: "cubic-bezier(0.35, 0.05, 0.2, 1)",
      });
  }
}

/** Follows a hand that holds the English word. */
export function dragWord(
  room: LettersRoom,
  slide: Slide,
  stroke: number,
  { pointerId, clientX, clientY }: PointerEvent,
  onEnd: (isOnWaw: boolean) => void,
): () => void {
  const { word } = room.english;
  const unit = unitOf(room);
  const way = wayToWaw(room, stroke);
  const goal = { x: way.x + slide.arabic, y: way.y };
  const grip = { x: clientX - slide.x, y: clientY - slide.y };
  const now = { ...slide };
  let isOnWaw = false;

  const onMove = (event: PointerEvent) => {
    const x = event.clientX - grip.x;
    const y = event.clientY - grip.y;
    isOnWaw = Math.hypot(x - goal.x, y - goal.y) < unit * 0.4;
    Object.assign(now, isOnWaw ? goal : { x, y });
    word.toggleAttribute("data-over", isOnWaw || Math.hypot(x, y) > unit * 0.5);
    moveWords(room, now);
  };
  const stop = () => {
    word.removeEventListener("pointermove", onMove);
    word.removeEventListener("pointerup", end);
    word.removeEventListener("pointercancel", end);
    word.removeAttribute("data-held");
  };
  const end = () => {
    stop();
    Object.assign(slide, now);
    onEnd(isOnWaw);
  };
  word.setPointerCapture(pointerId);
  word.setAttribute("data-held", "");
  word.addEventListener("pointermove", onMove);
  word.addEventListener("pointerup", end);
  word.addEventListener("pointercancel", end);
  return stop;
}
