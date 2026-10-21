"use client";

import { usePathname } from "next/navigation";
import { ViewTransition, type ReactNode } from "react";

import { useLevel, useMounted } from "./use-motion-level";

/**
 * The page change (spec 0005, AC-5 to AC-7): a crossfade at light, plus a
 * short slide from the inline end at full (CSS on `.fv-page`, keyed on
 * data-motion). At still, no class (default "none"), and globals.css leaves
 * the root unnamed, so the browser takes no page snapshot. Once, around the
 * pages in the edition layout.
 *
 * Keyed by pathname, so only a page change (the old page exits, the new one
 * enters) animates. An update inside the page, such as the draft body
 * streaming in, never does: React would crossfade the whole page for it, and
 * its focus restore after the async swap would undo a Tab pressed meanwhile.
 * "none" until mounted too, so a first load is never held back. Visitors get
 * page bodies with no Suspense at all (spec 0010).
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const level = useLevel();
  const mounted = useMounted();
  const animate = mounted && level !== "still";
  return (
    <ViewTransition
      key={pathname}
      enter={animate ? "fv-page" : undefined}
      exit={animate ? "fv-page" : undefined}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
