"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { whenSeen } from "./when-seen";

/** Lights the sockets one time, when the rail comes into view. */
export function LightsLive({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = root.current;
    if (!element) return;
    return whenSeen(element, { threshold: 0.25 }, () =>
      element.setAttribute("data-lit", ""),
    );
  }, []);
  return (
    <div ref={root} className="cs-net">
      {children}
    </div>
  );
}
