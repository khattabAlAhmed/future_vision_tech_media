"use client";

import { useEffect, useRef, type ReactNode } from "react";

import { followReader } from "./screen";

/** A line in the light of the hour you are reading. */
export function DayLive({ children }: { children: ReactNode }) {
  const sheet = useRef<HTMLDivElement>(null);
  const line = useRef<HTMLElement>(null);
  useEffect(() => {
    const [own, now] = [sheet.current, line.current];
    if (!own || !now) return;
    const rows = [...own.querySelectorAll<HTMLElement>("tbody tr")];
    return followReader(
      own,
      rows,
      () => innerHeight / 2,
      (i) => {
        const row = rows[i];
        if (!row) return;
        const top =
          row.getBoundingClientRect().top - own.getBoundingClientRect().top;
        now.style.transform = `translateY(${top.toFixed(1)}px)`;
        now.style.setProperty(
          "--vp-sun",
          getComputedStyle(row).getPropertyValue("--vp-sun"),
        );
      },
    );
  }, []);
  return (
    <div ref={sheet} className="vp-sheet">
      {children}
      <i ref={line} className="vp-now" aria-hidden="true" />
    </div>
  );
}
