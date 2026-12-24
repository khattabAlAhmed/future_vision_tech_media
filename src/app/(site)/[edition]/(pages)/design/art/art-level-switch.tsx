"use client";

import { useEffect } from "react";

import { applyLevel, resolveNow } from "@/components/motion/motion-store";
import { useLevel, useMounted } from "@/components/motion/use-motion-level";
import { cn } from "@/lib/cn";
import type { MotionLevel } from "@/lib/motion/level";

const levels = ["full", "light", "still"] as const satisfies MotionLevel[];

// Puts the visitor's own level back when the last switch leaves the page.
let mountedSwitches = 0;

/**
 * Previews each of the three motion levels on this page (spec 0021, AC-11).
 * The site's own switch has no "still" (it follows the device), so this one
 * sets the level through the motion store and saves nothing: leaving the
 * page or reloading it brings the visitor's own level back.
 */
export function ArtLevelSwitch({
  label,
  note,
  names,
}: {
  label: string;
  note: string;
  names: Record<MotionLevel, string>;
}) {
  const level = useLevel();
  const mounted = useMounted();

  useEffect(() => {
    mountedSwitches += 1;
    return () => {
      mountedSwitches -= 1;
      if (mountedSwitches === 0) applyLevel(resolveNow());
    };
  }, []);

  return (
    <div className="flex flex-col gap-2">
      <div
        role="group"
        aria-label={label}
        className="flex w-fit max-w-full flex-wrap border border-line"
      >
        {levels.map((item) => {
          const pressed = mounted && level === item;
          return (
            <button
              key={item}
              type="button"
              aria-pressed={pressed}
              onClick={() => applyLevel(item)}
              className={cn(
                "min-h-11 min-w-16 cursor-pointer px-4 text-small font-semibold",
                "focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus focus-visible:outline-solid",
                pressed
                  ? "bg-ink text-surface"
                  : "text-ink-muted hover:text-ink",
              )}
            >
              {names[item]}
            </button>
          );
        })}
      </div>
      <p className="text-small text-ink-muted">{note}</p>
    </div>
  );
}
