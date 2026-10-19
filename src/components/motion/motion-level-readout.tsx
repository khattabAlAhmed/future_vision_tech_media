"use client";

import type { MotionLevel } from "@/lib/motion/level";

import { useMotionLevel, useMounted } from "./use-motion-level";

/** The level in force right now, in the page's language (design preview). */
export function MotionLevelReadout({
  label,
  names,
}: {
  label: string;
  names: Record<MotionLevel, string>;
}) {
  const { level } = useMotionLevel();
  const mounted = useMounted();
  return (
    <p className="text-small text-ink-muted">
      {label}:{" "}
      <span data-testid="motion-level" className="font-semibold text-ink">
        {mounted ? names[level] : ""}
      </span>
    </p>
  );
}
