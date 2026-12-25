"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useLevel } from "@/components/motion/use-motion-level";

/** The plate itself: at `full` the brass names catch the light of the mouse. */
export function PlateLive({ children }: { children: ReactNode }) {
  const plate = useRef<HTMLDivElement>(null);
  const level = useLevel();

  useEffect(() => {
    const element = plate.current;
    if (level !== "full" || !element) return;
    const shine = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const box = element.getBoundingClientRect();
      const place = ((event.clientX - box.left) / box.width) * 100;
      element.style.setProperty("--ww-shine", `${place.toFixed(1)}%`);
    };
    element.addEventListener("pointermove", shine);
    return () => {
      element.removeEventListener("pointermove", shine);
      element.style.removeProperty("--ww-shine");
    };
  }, [level]);

  return (
    <div ref={plate} className="ww-plate" data-tone="dark">
      {children}
    </div>
  );
}
