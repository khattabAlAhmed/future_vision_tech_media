"use client";

import {
  useCallback,
  useRef,
  type CSSProperties,
  type PointerEvent,
  type ReactNode,
} from "react";

import { readLevel } from "@/components/motion/motion-store";
import type { Locale } from "@/lib/i18n/editions";

import { Bench } from "./bench";
import type { Group } from "./glass";
import { useGlass } from "./glass-provider";
import { identityVars, withVars } from "./parts";
import { roomViews } from "./pictures";
import { useLiveRoom } from "./use-live-room";
import type { BenchWords } from "./words";

const { wide } = roomViews;
const heights = [wide.card, wide.boxFront, wide.boxSide].flatMap((corners) =>
  corners.map(([, y]) => y),
);
/** What the picture may lose when a screen is low: never the window itself. */
const sceneVars: CSSProperties = withVars({
  "--foot": Math.max(...heights) + 0.012,
  "--head": Math.max(
    0,
    Math.min(wide.window[1], wide.sign[0][1], 0.135) - 0.015,
  ),
  "--shape": wide.width / wide.height,
});

/**
 * The first screen (AC-B1 to AC-B6): the page's own words, the room, and the
 * bench at its foot where the visitor changes the glass.
 */
export function RoomLive({
  locale,
  words,
  picture,
  children,
}: {
  locale: Locale;
  words: BenchWords;
  /** The finished picture, from the server. */
  picture: ReactNode;
  /** The title, the summary and the quote button. */
  children: ReactNode;
}) {
  const [{ identity }] = useGlass();
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const {
    isLive,
    isStill,
    open,
    light: lightRoom,
    lean: leanRoom,
    prepare,
    canvasKey,
  } = useLiveRoom(box, canvas, identity, locale, words.trade);

  /** One colour stands out, in the window and in the light it throws. */
  const light = useCallback(
    (group: Group | null) => {
      if (group) frame.current?.setAttribute("data-lit", group);
      else frame.current?.removeAttribute("data-lit");
      lightRoom(group);
    },
    [lightRoom],
  );

  function lean({ currentTarget, ...event }: PointerEvent) {
    if (event.pointerType !== "mouse" || readLevel() !== "full") return;
    const { left, top, width, height } = currentTarget.getBoundingClientRect();
    const across = ((event.clientX - left) / width - 0.5) * 2;
    const down = ((event.clientY - top) / height - 0.5) * 2;
    // The room is turned round for Arabic, and so is the way it leans.
    leanRoom(locale === "ar" ? across : -across, -down);
  }

  return (
    <section
      className="bi-stage"
      data-tone="dark"
      aria-labelledby="service-title"
      style={identityVars(identity)}
      onPointerMove={lean}
    >
      <div className="bi-scene" style={sceneVars}>
        <div ref={box} className="bi-room" data-live={isLive || undefined}>
          {picture}
          <canvas key={canvasKey} ref={canvas} aria-hidden />
        </div>
      </div>
      <div className="bi-words">{children}</div>
      <Bench
        frame={frame}
        locale={locale}
        words={words}
        isStill={isStill}
        onTouch={open}
        onLight={light}
        onPrepare={prepare}
      />
    </section>
  );
}
