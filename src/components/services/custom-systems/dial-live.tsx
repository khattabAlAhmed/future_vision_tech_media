"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useLevel } from "@/components/motion/use-motion-level";

import { startDial } from "./dial-engine";

/** The dial beside its stages. The movement itself is in dial-engine.ts. */
export function DialLive({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const isFull = useLevel() === "full";
  useEffect(
    () => (root.current ? startDial(root.current, isFull) : undefined),
    [isFull],
  );
  return (
    <div ref={root} className="cs-stages">
      {children}
    </div>
  );
}
