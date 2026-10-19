"use client";

import { useEffect, useState, type ReactNode } from "react";

import { useFullLayer } from "./full-bridge";

/**
 * A pill label ("View", "Play") that follows the pointer over a media area
 * at full, with a fine pointer only (spec 0005, piece defaults). Wrap one
 * `MediaFrame`. Decorative: the label is aria-hidden, and the native cursor
 * stays visible. Pass the label from the dictionary (`ui.motion.cursorView`
 * or `ui.motion.cursorPlay`).
 */
export function MediaCursor({
  label,
  children,
}: {
  label: string;
  children: ReactNode;
}) {
  const [area, setArea] = useState<HTMLElement | null>(null);
  const [pill, setPill] = useState<HTMLElement | null>(null);
  const full = useFullLayer();

  useEffect(() => {
    if (!full || !area || !pill) return;
    return full.mediaCursor(area, pill);
  }, [full, area, pill]);

  return (
    <div ref={setArea} className="relative">
      {children}
      <span
        ref={setPill}
        aria-hidden="true"
        className="pointer-events-none absolute top-0 z-10 bg-(--color-turquoise-400) px-3 py-1 text-small font-semibold whitespace-nowrap text-(--color-ink-950) opacity-0"
      >
        {label}
      </span>
    </div>
  );
}
