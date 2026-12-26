"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useLevel } from "@/components/motion/use-motion-level";

import { startRoute } from "./route";

/** Moves the parcel along the steps. The movement itself is in route.ts. */
export function RouteStepsLive({
  isDown,
  rider,
  children,
}: {
  /** Too many steps to stand side by side on any screen. */
  isDown: boolean;
  rider: ReactNode;
  /** The list items. */
  children: ReactNode;
}) {
  const route = useRef<HTMLDivElement>(null);
  const isFull = useLevel() === "full";

  useEffect(() => {
    if (route.current) return startRoute(route.current, isFull);
  }, [isFull, children]);

  return (
    <div ref={route} className="os-route" data-down={isDown || undefined}>
      <div className="os-rail" aria-hidden="true">
        <span className="os-rider">{rider}</span>
      </div>
      <ol>{children}</ol>
    </div>
  );
}
