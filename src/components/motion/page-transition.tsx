"use client";

import { usePathname } from "next/navigation";
import { useState, ViewTransition, type ReactNode } from "react";

import {
  crossingFor,
  doorOfPath,
  type SlugDoors,
} from "@/lib/motion/door-crossing";

import { useLevel, useMounted } from "./use-motion-level";

/**
 * The page change (spec 0005, AC-5 to AC-7): a crossfade at light, plus a
 * short slide from the inline end at full (CSS on `.fv-page`, keyed on
 * data-motion). At still, no class (default "none"), and globals.css leaves
 * the root unnamed, so the browser takes no page snapshot. Once, around the
 * pages in the edition layout.
 *
 * At full, entering a door from outside it plays that door's crossing
 * instead (spec 0019, AC-5): the V assembles into Built (`.fv-door-built`),
 * an iris opens into Seen (`.fv-door-seen`). The door of each path comes from
 * the path or `slugDoors` (the shell's services), and the origin from the
 * previous path kept in state, so no request is made.
 *
 * Keyed by pathname, so only a page change (the old page exits, the new one
 * enters) animates. An update inside the page, such as the draft body
 * streaming in, never does: React would crossfade the whole page for it, and
 * its focus restore after the async swap would undo a Tab pressed meanwhile.
 * "none" until mounted too, so a first load is never held back. Visitors get
 * page bodies with no Suspense at all (spec 0010).
 */
export function PageTransition({
  slugDoors,
  children,
}: {
  slugDoors: SlugDoors;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const level = useLevel();
  const mounted = useMounted();
  // The previous path, updated while rendering the new one (React's pattern
  // for state derived from a changed value), so the entering page knows it.
  const [paths, setPaths] = useState({ from: pathname, to: pathname });
  if (paths.to !== pathname) setPaths({ from: paths.to, to: pathname });

  const animate = mounted && level !== "still";
  const crossing =
    level === "full"
      ? crossingFor(
          doorOfPath(paths.from, slugDoors),
          doorOfPath(pathname, slugDoors),
        )
      : null;
  const enter = crossing ? `fv-door-${crossing}` : "fv-page";
  return (
    <ViewTransition
      key={pathname}
      enter={animate ? enter : undefined}
      exit={animate ? "fv-page" : undefined}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
