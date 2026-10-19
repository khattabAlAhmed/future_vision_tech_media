"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

import { readChoice } from "@/lib/motion/level";

import { setActiveFullLayer, type FullLayer } from "./full-bridge";
import { applyLevel, resolveNow } from "./motion-store";
import { useMotionLevel } from "./use-motion-level";

/** Runs `task` on idle after the window load event (AC-7); returns a cancel. */
function whenIdleAfterLoad(task: () => void): () => void {
  let idle: number | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  const schedule = () => {
    if ("requestIdleCallback" in window) idle = requestIdleCallback(task);
    else timer = setTimeout(task, 2000);
  };
  if (document.readyState === "complete") schedule();
  else window.addEventListener("load", schedule, { once: true });
  return () => {
    window.removeEventListener("load", schedule);
    if (idle !== undefined) cancelIdleCallback(idle);
    clearTimeout(timer);
  };
}

/** The first element in <main> whose top is at or below the viewport top. */
function firstInView(): { element: Element; top: number } | null {
  for (const element of document.querySelectorAll("main *")) {
    const { top } = element.getBoundingClientRect();
    if (top >= 0) return { element, top };
  }
  return null;
}

/** Re-resolves the level on Auto; signals never change an explicit choice. */
function resolveAuto(): void {
  if (readChoice(document.cookie) === "auto") applyLevel(resolveNow("auto"));
}

/**
 * Keeps the motion level running (spec 0005): resolves Auto again on each
 * new pathname and on a back or forward cache restore (AC-10), loads the
 * full layer only at full and tears it down when the level leaves (AC-4,
 * AC-7), and falls back to light if it cannot load (AC-8). Once, in the
 * edition layout.
 */
export function MotionRuntime() {
  const { level } = useMotionLevel();
  const pathname = usePathname();
  const lastPathname = useRef(pathname);

  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    resolveAuto();
  }, [pathname]);

  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) resolveAuto();
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  useEffect(() => {
    if (level !== "full") return;
    let cancelled = false;
    let running: FullLayer | null = null;

    const cancelIdle = whenIdleAfterLoad(() => {
      performance.mark("fv-motion-load");
      import("./full")
        .then((layer) => {
          if (cancelled) return;
          layer.startFull();
          running = layer;
          setActiveFullLayer(layer);
        })
        .catch((error: unknown) => {
          if (cancelled) return;
          console.error("The full motion layer failed to load.", error);
          applyLevel("light");
        });
    });

    return () => {
      cancelled = true;
      cancelIdle();
      if (!running) return;
      // Keep the visitor's place: the first element in view stays put.
      const anchor = firstInView();
      running.stopFull();
      setActiveFullLayer(null);
      if (anchor) {
        const shift = anchor.element.getBoundingClientRect().top - anchor.top;
        window.scrollTo({ top: window.scrollY + shift, behavior: "instant" });
      }
    };
  }, [level]);

  return null;
}
