"use client";

import { useEffect, useRef, type MouseEvent, type ReactNode } from "react";

import { readLevel } from "@/components/motion/motion-store";

import type { Point } from "../shared/pictures";
import { litPanes } from "./fan";
import { withVars } from "./parts";
import { phoneScreen, watchAwake } from "./screen";

/** The line across the screen that a stage has to reach, from the top. */
const readingLine = () => (matchMedia(phoneScreen).matches ? 0.56 : 0.5);

/** Scrolls until a stage stands on the reading line. */
function goTo(stage: Element) {
  const { top, height } = stage.getBoundingClientRect();
  scrollTo({
    top: scrollY + top + height / 2 - innerHeight * readingLine(),
    behavior: readLevel() === "full" ? "smooth" : "instant",
  });
}

/** Lights the window as far as the stage the visitor reads. */
export function StepsLive({
  count,
  window: fan,
  panes,
  children,
}: {
  count: number;
  /** The dark window and the light of each pane, from the server. */
  window: ReactNode;
  /** The panes that lead to a stage. */
  panes: readonly { key: string; title: string; center: Point }[];
  /** The list items. */
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const [whole, stages] = [root.current, list.current];
    if (!whole || !stages) return;
    const lights = whole.querySelectorAll(".bi-lamp");
    let shown: number | null = null;

    const light = () => {
      const line = innerHeight * readingLine();
      const now = [...stages.children].findLastIndex(
        (stage) => stage.getBoundingClientRect().top < line,
      );
      if (now === shown) return;
      shown = now;
      const lit = litPanes(now, count);
      lights.forEach((pane, i) => pane.toggleAttribute("data-lit", i < lit));
      [...stages.children].forEach((stage, i) => {
        if (i === now) stage.setAttribute("aria-current", "step");
        else stage.removeAttribute("aria-current");
      });
      whole.toggleAttribute("data-live", true);
    };
    const unlisten = () => {
      removeEventListener("scroll", light);
      removeEventListener("resize", light);
    };
    const unwatch = watchAwake(whole, (isAwake) => {
      unlisten();
      if (!isAwake) return;
      addEventListener("scroll", light, { passive: true });
      addEventListener("resize", light);
      light();
    });
    return () => {
      unwatch();
      unlisten();
      // As the server sent it: every stage readable and the window lit.
      whole.removeAttribute("data-live");
      lights.forEach((pane) => pane.toggleAttribute("data-lit", true));
      for (const stage of stages.children)
        stage.removeAttribute("aria-current");
    };
  }, [count, children]);

  function goToPressed({ target }: MouseEvent) {
    const stage = target instanceof Element ? target.closest("li") : null;
    if (stage) goTo(stage);
  }

  return (
    <div ref={root} className="bi-stages">
      <div className="bi-stay">
        <div className="bi-fan">
          {fan}
          {panes.map(({ key, title, center: [x, y] }, i) => (
            <button
              key={key}
              type="button"
              aria-label={title}
              style={withVars({ "--x": `${x * 100}%`, "--y": `${y * 100}%` })}
              onClick={() => {
                const stage = list.current?.children[i];
                if (stage) goTo(stage);
              }}
            />
          ))}
        </div>
      </div>
      {/* The panes are the same way for a keyboard. A press on the text of a
          stage is only a shorter one for a hand. */}
      <ol ref={list} onClick={goToPressed}>
        {children}
      </ol>
    </div>
  );
}
