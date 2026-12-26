"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";

import { readLevel, subscribeMotion } from "@/components/motion/motion-store";

import { withVars } from "./parts";
import { smallScreen, watchAwake } from "./screen";

/** Which lamps are on, from where they are in the window. */
function lightLamps(list: HTMLElement, isDown: boolean) {
  const { top } = list.getBoundingClientRect();
  const isStill = readLevel() === "still";
  [...list.children].forEach((lamp, i) => {
    const isReached = isDown
      ? lamp.getBoundingClientRect().top < innerHeight * 0.6
      : top < innerHeight * (0.74 - i * 0.07);
    // Once it is on it stays on.
    if (isStill || isReached) lamp.toggleAttribute("data-lit", true);
  });
}

/** One push, and the lamp comes to rest by itself. */
const swinging = Array.from({ length: 25 }, (_, i) => ({
  transform: `rotate(${(2.6 * Math.exp(-i / 8) * Math.sin(i * 0.9)).toFixed(3)}deg)`,
}));

/** Lights the lamps on the way down, and lets one swing under the mouse. */
export function LampsLive({
  count,
  isDown,
  children,
}: {
  count: number;
  /** Too many lamps to hang side by side on any screen. */
  isDown: boolean;
  /** The list items. */
  children: ReactNode;
}) {
  const root = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = root.current;
    if (!list) return;
    const small = matchMedia(smallScreen);
    const light = () => lightLamps(list, isDown || small.matches);
    const unwatch = watchAwake(list, (isAwake) => {
      removeEventListener("scroll", light);
      if (!isAwake) return;
      addEventListener("scroll", light, { passive: true });
      light();
    });
    const unsubscribe = subscribeMotion(light);
    return () => {
      unwatch();
      unsubscribe();
      removeEventListener("scroll", light);
      for (const lamp of list.children) lamp.removeAttribute("data-lit");
    };
  }, [isDown, children]);

  function sway({ pointerType, target, relatedTarget }: PointerEvent) {
    if (pointerType !== "mouse" || readLevel() !== "full") return;
    if (isDown || matchMedia(smallScreen).matches) return;
    if (!(target instanceof Element)) return;
    const lamp = target.closest("li");
    if (
      !lamp ||
      (relatedTarget instanceof Node && lamp.contains(relatedTarget))
    )
      return;
    const pendant = lamp.querySelector(".aa-pendant");
    if (pendant?.getAnimations().length === 0)
      pendant.animate(swinging, { duration: 2600 });
  }

  return (
    <div
      className="aa-hang"
      data-down={isDown || undefined}
      style={withVars({ "--aa-count": count })}
    >
      <i className="aa-rail" aria-hidden="true" />
      <ol ref={root} className="web-wrap" onPointerOver={sway}>
        {children}
      </ol>
    </div>
  );
}
