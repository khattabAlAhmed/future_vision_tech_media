"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { useLevel } from "@/components/motion/use-motion-level";
import { cn } from "@/lib/cn";

/**
 * The art system's one client component (spec 0020.1, AC-K3). It watches
 * its server rendered child and writes `data-art-state` on the first
 * `[data-art]` inside: `in` when 25% of it is in view; at `full` it then
 * toggles `out` and `in` as the piece leaves and returns (so idle loops
 * pause off screen); at `light` it stops after the first `in`. At `still`,
 * or with no IntersectionObserver, it writes `in` at once.
 */
export function ArtTrigger({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const level = useLevel();

  useEffect(() => {
    const art = ref.current?.querySelector<SVGElement>("[data-art]");
    if (!art) return;
    const write = (state: "in" | "out") =>
      art.setAttribute("data-art-state", state);
    if (level === "still" || typeof IntersectionObserver === "undefined") {
      write("in");
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          write("in");
          if (level !== "full") observer.disconnect();
        } else if (art.getAttribute("data-art-state") === "in") {
          write("out");
        }
      },
      { threshold: 0.25 },
    );
    observer.observe(art);
    return () => observer.disconnect();
  }, [level]);

  return (
    <div ref={ref} data-art-trigger="" className={cn(className)}>
      {children}
    </div>
  );
}
