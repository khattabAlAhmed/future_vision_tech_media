"use client";

import { ViewTransition, type ReactNode } from "react";

import { useMotionLevel } from "./use-motion-level";

/**
 * The page change (spec 0005, AC-5 to AC-7): a crossfade at light, plus a
 * short slide from the inline end at full (CSS on `.fv-page`, keyed on
 * data-motion). At still, `default="none"`, so the browser takes no page
 * snapshots at all. Once, around the pages in the edition layout.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { level } = useMotionLevel();
  return (
    <ViewTransition default={level === "still" ? "none" : "fv-page"}>
      {children}
    </ViewTransition>
  );
}
